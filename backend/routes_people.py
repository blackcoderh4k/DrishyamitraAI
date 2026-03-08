from flask import Blueprint, request, jsonify
from models import db, Photo, Face, Person
from auth import token_required
from sqlalchemy import distinct

people_bp = Blueprint('people', __name__)

@people_bp.route('/', methods=['GET'])
@token_required
def get_people(current_user):
    """
    Return all detected persons who appear in this user's photos,
    with their photo count and a sample photo thumbnail.
    """
    # Get all person IDs that have faces in this user's photos
    face_rows = (
        db.session.query(Face.person_id, Face.photo_id, Face.bounding_box)
        .join(Photo, Photo.id == Face.photo_id)
        .filter(Photo.user_id == current_user.id, Face.person_id.isnot(None))
        .all()
    )

    # Group by person_id
    person_map = {}
    for face in face_rows:
        pid = face.person_id
        if pid not in person_map:
            person_map[pid] = {
                'person_id': pid,
                'photo_ids': set(),
                'sample_photo_id': face.photo_id,
                'sample_bbox': face.bounding_box
            }
        person_map[pid]['photo_ids'].add(face.photo_id)

    result = []
    for pid, info in person_map.items():
        person = Person.query.get(pid)
        if not person:
            continue

        # Get sample photo filename
        sample_photo = Photo.query.get(info['sample_photo_id'])
        result.append({
            'person_id': pid,
            'name': person.name,
            'photo_count': len(info['photo_ids']),
            'sample_photo': sample_photo.filename if sample_photo else None,
            'sample_bbox': info['sample_bbox']
        })

    # Sort by photo_count descending
    result.sort(key=lambda x: x['photo_count'], reverse=True)
    return jsonify(result), 200


@people_bp.route('/<int:person_id>/photos', methods=['GET'])
@token_required
def get_person_photos(current_user, person_id):
    """
    Return all photos containing the specified person, for the current user.
    """
    face_rows = (
        db.session.query(Face.photo_id)
        .join(Photo, Photo.id == Face.photo_id)
        .filter(
            Photo.user_id == current_user.id,
            Face.person_id == person_id
        )
        .distinct()
        .all()
    )

    photo_ids = [row.photo_id for row in face_rows]
    photos = Photo.query.filter(Photo.id.in_(photo_ids)).order_by(Photo.uploaded_at.desc()).all()

    return jsonify([{
        'id': p.id,
        'filename': p.filename,
        'event_name': p.event_name,
        'category': p.category,
        'face_count': len(p.faces),
        'uploaded_at': p.uploaded_at.isoformat()
    } for p in photos]), 200


@people_bp.route('/<int:person_id>/rename', methods=['PATCH'])
@token_required
def rename_person(current_user, person_id):
    """
    Allow users to set a custom name for a detected person.
    """
    data = request.get_json()
    new_name = data.get('name', '').strip()
    if not new_name:
        return jsonify({'message': 'Name cannot be empty'}), 400

    # Verify this person belongs to the user's photos
    face = (
        db.session.query(Face)
        .join(Photo, Photo.id == Face.photo_id)
        .filter(Photo.user_id == current_user.id, Face.person_id == person_id)
        .first()
    )
    if not face:
        return jsonify({'message': 'Person not found'}), 404

    person = Person.query.get(person_id)
    person.name = new_name
    db.session.commit()

    return jsonify({'message': 'Name updated', 'name': new_name}), 200
