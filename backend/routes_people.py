from flask import Blueprint, request, jsonify
from models import db, Photo, Face, Person
from auth import token_required
from sqlalchemy import distinct, func
from sqlalchemy.orm import joinedload
import logging

logger = logging.getLogger(__name__)

people_bp = Blueprint('people', __name__)


@people_bp.route('/debug', methods=['GET'])
@token_required
def debug_people(current_user):
    """Debug endpoint: shows all faces and persons in DB for this user."""
    try:
        face_rows = (
            db.session.query(Face.id, Face.person_id, Face.photo_id)
            .join(Photo, Photo.id == Face.photo_id)
            .filter(Photo.user_id == current_user.id)
            .all()
        )
        persons = Person.query.filter_by(user_id=current_user.id).all()
        return jsonify({
            'user_id': current_user.id,
            'total_faces': len(face_rows),
            'faces': [{'face_id': f.id, 'person_id': f.person_id, 'photo_id': f.photo_id} for f in face_rows],
            'total_persons': len(persons),
            'persons': [{'person_id': p.id, 'name': p.name} for p in persons],
        }), 200
    except Exception as e:
        logger.error(f"Debug endpoint error: {e}")
        return jsonify({'message': f'Error: {str(e)}'}), 500


@people_bp.route('/', methods=['GET'])
@token_required
def get_people(current_user):
    """
    Return all detected persons who appear in this user's photos,
    with their photo count and a sample photo thumbnail.
    """
    try:
        # Get all faces with person info for this user's photos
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

        if not person_map:
            return jsonify([]), 200

        # Bulk-fetch all persons and sample photos in two queries
        all_pids = list(person_map.keys())
        all_sample_ids = list(set(info['sample_photo_id'] for info in person_map.values()))

        persons_by_id = {
            p.id: p for p in Person.query.filter(Person.id.in_(all_pids)).all()
        }
        photos_by_id = {
            p.id: p for p in Photo.query.filter(Photo.id.in_(all_sample_ids)).all()
        }

        result = []
        for pid, info in person_map.items():
            person = persons_by_id.get(pid)
            if not person:
                continue

            sample_photo = photos_by_id.get(info['sample_photo_id'])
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

    except Exception as e:
        logger.error(f"get_people error: {e}")
        return jsonify({'message': f'Error loading people: {str(e)}'}), 500


@people_bp.route('/<int:person_id>/photos', methods=['GET'])
@token_required
def get_person_photos(current_user, person_id):
    """
    Return all photos containing the specified person, for the current user.
    """
    try:
        logger.info(f"Fetching photos for person_id={person_id}, user_id={current_user.id}")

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
        logger.info(f"Found {len(photo_ids)} photos for person_id={person_id}")

        # Use joinedload to avoid N+1 queries on p.faces
        photos = (
            Photo.query
            .options(joinedload(Photo.faces))
            .filter(Photo.id.in_(photo_ids))
            .order_by(Photo.uploaded_at.desc())
            .all()
        )

        return jsonify([{
            'id': p.id,
            'filename': p.filename,
            'event_name': p.event_name,
            'category': p.category,
            'face_count': len(p.faces),
            'uploaded_at': p.uploaded_at.isoformat()
        } for p in photos]), 200

    except Exception as e:
        logger.error(f"get_person_photos error: {e}")
        return jsonify({'message': f'Error loading photos: {str(e)}'}), 500


@people_bp.route('/<int:person_id>/rename', methods=['PATCH'])
@token_required
def rename_person(current_user, person_id):
    """
    Allow users to set a custom name for a detected person.
    """
    try:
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

        person = db.session.get(Person, person_id)
        if not person:
            return jsonify({'message': 'Person not found in DB'}), 404
        person.name = new_name
        db.session.commit()

        return jsonify({'message': 'Name updated', 'name': new_name}), 200

    except Exception as e:
        logger.error(f"rename_person error: {e}")
        return jsonify({'message': f'Error renaming: {str(e)}'}), 500
