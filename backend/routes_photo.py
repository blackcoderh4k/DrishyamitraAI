import os
import uuid
from flask import Blueprint, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from models import db, Photo, Face
from auth import token_required
from sqlalchemy.orm import joinedload
from PIL import Image, ExifTags
import os

photo_bp = Blueprint('photos', __name__)

UPLOAD_FOLDER = os.environ.get('UPLOAD_FOLDER', '/data/photos')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@photo_bp.route('/upload', methods=['POST'])
@token_required
def upload_photo(current_user):
    if 'file' not in request.files:
        return jsonify({'message': 'No file part in the request'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'message': 'No selected file'}), 400
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # Add uuid to prevent overwriting
        unique_filename = f"{uuid.uuid4().hex}_{filename}"
        filepath = os.path.join(UPLOAD_FOLDER, unique_filename)
        
        file.save(filepath)

        # Determine native file category heuristically
        lower_name = file.filename.lower()
        derived_category = 'other'
        if 'screenshot' in lower_name:
            derived_category = 'screenshots'
        elif 'whatsapp' in lower_name or 'download' in lower_name:
            derived_category = 'downloads'
        elif lower_name.endswith('.pdf') or 'doc' in lower_name or 'scan' in lower_name:
            derived_category = 'documents'
            
        # Create database record
        new_photo = Photo(
            user_id=current_user.id,
            filename=unique_filename,
            filepath=filepath,
            event_name=request.form.get('event_name', None),
            category=derived_category
        )
        db.session.add(new_photo)
        db.session.commit()

        # Trigger Celery task for face detection & recognition here
        from tasks import process_photo_task
        process_photo_task.delay(new_photo.id)

        return jsonify({'message': 'Photo uploaded successfully', 'photo_id': new_photo.id}), 201

    return jsonify({'message': 'File type not allowed'}), 400

@photo_bp.route('/analyze_all', methods=['POST'])
@token_required
def analyze_all_photos(current_user):
    # Fetch all photos belonging to the user
    photos = Photo.query.filter_by(user_id=current_user.id).all()
    
    if not photos:
        return jsonify({'message': 'No photos found to analyze.'}), 200
        
    from tasks import process_photo_task
    # Trigger Celery task for each photo
    for photo in photos:
        process_photo_task.delay(photo.id)
        
    return jsonify({
        'message': f'Analysis started for {len(photos)} photos.',
        'count': len(photos)
    }), 202

@photo_bp.route('/dashboard_stats', methods=['GET'])
@token_required
def dashboard_stats(current_user):
    # Total photos
    total_photos = Photo.query.filter_by(user_id=current_user.id).count()
    
    # Recognized faces (Unique people identified in user's photos)
    recognized_faces = db.session.query(Face.person_id).join(Photo).filter(
        Photo.user_id == current_user.id,
        Face.person_id.isnot(None)
    ).distinct().count()
    
    # Smart albums (unique event_names)
    smart_albums = db.session.query(Photo.event_name).filter(
        Photo.user_id == current_user.id,
        Photo.event_name.isnot(None)
    ).distinct().count()

    # Recent Highlights (last 4 photos)
    recent_photos = (
        Photo.query
        .options(joinedload(Photo.faces))
        .filter_by(user_id=current_user.id)
        .order_by(Photo.uploaded_at.desc())
        .limit(4)
        .all()
    )
    recent_highlights = []
    for p in recent_photos:
        recent_highlights.append({
            'photo_id': p.id,
            'filename': p.filename,
            'event_name': p.event_name,
            'face_count': len(p.faces)
        })

    return jsonify({
        'total_photos': total_photos,
        'recognized_faces': recognized_faces,
        'smart_albums': smart_albums,
        'recent_highlights': recent_highlights
    }), 200

@photo_bp.route('/<filename>', methods=['GET'])
def serve_photo(filename):
    try:
        return send_from_directory(UPLOAD_FOLDER, filename)
    except Exception as e:
        return str(e), 404

@photo_bp.route('/', methods=['GET'])
@token_required
def get_photos(current_user):
    photos = (
        Photo.query
        .options(joinedload(Photo.faces))
        .filter_by(user_id=current_user.id)
        .order_by(Photo.uploaded_at.desc())
        .all()
    )
    
    return jsonify([{
        'id': p.id,
        'filename': p.filename,
        'filepath': p.filepath,
        'event_name': p.event_name,
        'category': p.category,
        'face_count': len(p.faces),
        'uploaded_at': p.uploaded_at.isoformat()
    } for p in photos]), 200

@photo_bp.route('/<int:photo_id>', methods=['DELETE'])
@token_required
def delete_photo(current_user, photo_id):
    photo = Photo.query.filter_by(id=photo_id, user_id=current_user.id).first()
    if not photo:
        return jsonify({'message': 'Photo not found'}), 404
    
    # Remove file from physical disk storage
    if os.path.exists(photo.filepath):
        try:
            os.remove(photo.filepath)
        except OSError:
            pass # Continue even if file is missing
            
    # Explicitly delete child Face records to prevent Foreign Key constraint errors
    faces = Face.query.filter_by(photo_id=photo.id).all()
    for face in faces:
        db.session.delete(face)
        
    # Delete Photo from database
    db.session.delete(photo)
    db.session.commit()
    
    return jsonify({'message': 'Photo and embeddings deleted successfully'}), 200

@photo_bp.route('/<int:photo_id>/metadata', methods=['GET'])
@token_required
def get_photo_metadata(current_user, photo_id):
    photo = Photo.query.filter_by(id=photo_id, user_id=current_user.id).first()
    if not photo:
        return jsonify({'message': 'Photo not found'}), 404
        
    try:
        # Extract original filename (removing uuid prefix)
        original_name = photo.filename.split('_', 1)[1] if '_' in photo.filename else photo.filename
        
        # Get physical file size
        filesize_bytes = os.path.getsize(photo.filepath)
        filesize_kb = round(filesize_bytes / 1024, 2)
        
        img = Image.open(photo.filepath)
        metadata = {
            'original_filename': original_name,
            'format': img.format,
            'mode': img.mode,
            'dimensions': f"{img.size[0]} x {img.size[1]}",
            'filesize': f"{filesize_kb} KB",
            'date_taken': "Unknown",
            'camera': "Unknown"
        }
        
        # Extract EXIF tags
        exif_data = img._getexif()
        if exif_data:
            for tag_id, value in exif_data.items():
                tag = ExifTags.TAGS.get(tag_id, tag_id)
                if tag == 'DateTimeOriginal':
                    metadata['date_taken'] = str(value)
                elif tag == 'Make':
                    make = str(value).strip('\x00')
                    metadata['camera'] = f"{make} " + metadata.get('camera', '').replace('Unknown', '')
                elif tag == 'Model':
                    model = str(value).strip('\x00')
                    curr_camera = metadata.get('camera', 'Unknown').replace('Unknown', '')
                    metadata['camera'] = f"{curr_camera} {model}".strip()

        return jsonify(metadata), 200
    except Exception as e:
        return jsonify({'message': f"Failed to parse metadata: {str(e)}"}), 500
