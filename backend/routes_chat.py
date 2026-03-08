from flask import Blueprint, request, jsonify
from auth import token_required
from models import db, Photo, Person, Face, DeliveryHistory
from chatbot import parse_user_intent
from delivery import send_via_email, send_via_whatsapp

chat_bp = Blueprint('chat', __name__)

@chat_bp.route('/query', methods=['POST'])
@token_required
def chat_query(current_user):
    data = request.get_json()
    query = data.get('query')
    if not query:
        return jsonify({'message': 'Query is required'}), 400
    
    intent_data = parse_user_intent(query)
    if not intent_data:
        return jsonify({'message': "I'm sorry, I couldn't process that request right now."}), 400
    
    intent = intent_data.get('intent')
    params = intent_data.get('parameters', {})
    
    # Simple search logic
    photos_query = Photo.query.filter_by(user_id=current_user.id)
    
    if params.get('person_name'):
        person = Person.query.filter(Person.name.ilike(f"%{params['person_name']}%")).first()
        if person:
            faces = Face.query.filter_by(person_id=person.id).all()
            photo_ids = [f.photo_id for f in faces]
            photos_query = photos_query.filter(Photo.id.in_(photo_ids))
        else:
            # If person not found, return empty results early
            photos_query = photos_query.filter(False)
            
    if params.get('event_name'):
        photos_query = photos_query.filter(Photo.event_name.ilike(f"%{params['event_name']}%"))
        
    matched_photos = photos_query.all()
    
    if intent == 'search_photos':
        return jsonify({
            'message': f"Found {len(matched_photos)} matching photos.",
            'photos': [{'id': p.id, 'filename': p.filename} for p in matched_photos]
        }), 200
        
    elif intent == 'deliver_photos':
        if not matched_photos:
            return jsonify({'message': "No photos found matching your criteria to deliver."}), 404
            
        delivery_type = params.get('delivery_type')
        if not delivery_type:
            if params.get('recipient_whatsapp'):
                delivery_type = 'whatsapp'
            elif params.get('recipient_email'):
                delivery_type = 'email'
                
        photo_paths = [p.filepath for p in matched_photos]
        
        success = False
        recipient = None
        
        if delivery_type == 'email' and params.get('recipient_email'):
            recipient = params['recipient_email']
            success = send_via_email(recipient, photo_paths)
            if not success:
                return jsonify({'message': f"Failed to send email. Check credentials or receiver address."}), 400
            
        elif delivery_type == 'whatsapp' and params.get('recipient_whatsapp'):
            recipient = str(params['recipient_whatsapp']).replace(" ", "")
            if len(recipient) == 10 and recipient.isdigit():
                recipient = f"+91{recipient}"
                
            success = send_via_whatsapp(recipient, photo_paths)
            if success != True:
                return jsonify({'message': f"Twilio WhatsApp sending failed: {success}"}), 400
            
        if success == True and recipient:
            history = DeliveryHistory(
                user_id=current_user.id,
                recipient=recipient,
                delivery_type=delivery_type,
                status='sent'
            )
            db.session.add(history)
            db.session.commit()
            return jsonify({'message': f"Successfully initiated delivery of {len(matched_photos)} photos via {delivery_type}."}), 200
            
        return jsonify({'message': "Failed to deliver. Make sure you provided a valid email or WhatsApp number."}), 400

    return jsonify({'message': "Unknown intent. Try asking in a different way."}), 400
