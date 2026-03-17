from flask import Blueprint, request, jsonify
from auth import token_required
from models import db, Photo, Person, Face, DeliveryHistory
from chatbot import parse_user_intent, get_general_response
from delivery import send_via_email, send_via_whatsapp

chat_bp = Blueprint('chat', __name__)

def build_photo_url(req, filename):
    """Build a publicly accessible URL for a photo file."""
    # Uses the incoming request's host to construct the URL
    base_url = req.host_url.rstrip('/')
    return f"{base_url}/api/photos/{filename}"

@chat_bp.route('/query', methods=['POST'])
@token_required
def chat_query(current_user):
    data = request.get_json()
    query = data.get('query')
    if not query:
        return jsonify({'message': 'Query is required'}), 400

    intent_data = parse_user_intent(query)
    if not intent_data:
        return jsonify({'message': "I'm sorry, I couldn't process that request right now. Please try again!"}), 400

    intent = intent_data.get('intent')
    params = intent_data.get('parameters', {})

    # ✅ FIX: Handle general/conversational queries with a natural AI response
    if intent == 'general_chat':
        response_text = get_general_response(query)
        return jsonify({'message': response_text}), 200

    # Build photo query scoped to this user
    photos_query = Photo.query.filter_by(user_id=current_user.id)

    if params.get('person_name'):
        # ✅ FIX: Find person scoped to the current user's people only
        person = (
            Person.query
            .filter(
                Person.user_id == current_user.id,
                Person.name.ilike(f"%{params['person_name']}%")
            )
            .first()
        )
        if person:
            faces = Face.query.filter_by(person_id=person.id).all()
            photo_ids = [f.photo_id for f in faces]
            photos_query = photos_query.filter(Photo.id.in_(photo_ids))
        else:
            photos_query = photos_query.filter(False)

    if params.get('event_name'):
        photos_query = photos_query.filter(Photo.event_name.ilike(f"%{params['event_name']}%"))

    matched_photos = photos_query.all()

    if intent == 'search_photos':
        if not matched_photos:
            name_hint = params.get('person_name') or params.get('event_name') or 'your criteria'
            return jsonify({'message': f"No photos found matching '{name_hint}'. Try uploading more photos or adjusting the name."}), 200
        return jsonify({
            'message': f"Found {len(matched_photos)} photo(s) matching your request.",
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
                return jsonify({'message': "Failed to send email. Please check your email credentials in the server settings."}), 400

        elif delivery_type == 'whatsapp' and params.get('recipient_whatsapp'):
            recipient = str(params['recipient_whatsapp']).replace(" ", "")
            if len(recipient) == 10 and recipient.isdigit():
                recipient = f"+91{recipient}"

            # ✅ FIX: Build public URLs so Twilio can fetch and send actual photo images
            media_urls = [build_photo_url(request, p.filename) for p in matched_photos]
            success = send_via_whatsapp(recipient, photo_paths, media_urls=media_urls)
            if success != True:
                return jsonify({'message': f"WhatsApp sending failed: {success}"}), 400

        if success == True and recipient:
            history = DeliveryHistory(
                user_id=current_user.id,
                recipient=recipient,
                delivery_type=delivery_type,
                status='sent'
            )
            db.session.add(history)
            db.session.commit()
            return jsonify({'message': f"Successfully sent {len(matched_photos)} photo(s) via {delivery_type} to {recipient}!"}), 200

        return jsonify({'message': "Could not deliver. Please provide a valid email address or WhatsApp number."}), 400

    return jsonify({'message': "I'm not sure what you meant. Try asking me to 'find photos of [name]' or 'send photos to [email]'."}), 400
