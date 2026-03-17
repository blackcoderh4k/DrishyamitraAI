import os
from celery import Celery
from app import create_app
from models import db, Photo, Face, Person
from ai_service import extract_faces_and_embeddings, calculate_cosine_similarity
import numpy as np

celery_app = Celery(
    'drishyamitra_tasks',
    broker=os.environ.get('REDIS_URL', 'redis://redis:6379/0'),
    backend=os.environ.get('REDIS_URL', 'redis://redis:6379/0')
)

# We initialize a Flask app context for Celery worker to use SQLAlchemy
flask_app = create_app()

@celery_app.task
def process_photo_task(photo_id):
    with flask_app.app_context():
        try:
            photo = db.session.get(Photo, photo_id)
            if not photo:
                return f"Photo {photo_id} not found"

            user_id = photo.user_id

            # Clean up any existing faces for this photo to make the task idempotent
            existing_photo_faces = Face.query.filter_by(photo_id=photo.id).all()
            for old_face in existing_photo_faces:
                db.session.delete(old_face)
            if existing_photo_faces:
                db.session.commit()

            faces_data = extract_faces_and_embeddings(photo.filepath)

            if not faces_data:
                return f"No faces detected in photo {photo_id}"

            # FIX: Only compare against faces from OTHER photos belonging to this user
            # Previously this included faces from the same photo, causing incorrect merges
            existing_faces = (
                Face.query
                .join(Photo, Face.photo_id == Photo.id)
                .filter(Photo.user_id == user_id, Face.photo_id != photo.id)
                .all()
            )

            # Track new faces added in this photo to avoid matching within same photo
            new_faces_this_photo = []

            for face_info in faces_data:
                embedding = face_info['embedding']
                bbox = face_info['bbox']

                best_match_person_id = None
                best_similarity = -1

                # Facenet512 cosine similarity: same person typically scores 0.55-0.85
                # Different people typically score below 0.45
                # 0.68 is the sweet spot — strict enough to avoid false merges,
                # loose enough to group the same person across different photos
                THRESHOLD = 0.68

                # Compare against faces from OTHER photos only
                for existing_face in existing_faces:
                    sim = calculate_cosine_similarity(embedding, existing_face.embedding)
                    if sim > best_similarity and sim >= THRESHOLD:
                        best_similarity = sim
                        if existing_face.person_id:
                            best_match_person_id = existing_face.person_id

                # Also compare against other faces from THIS photo that were already processed
                # This groups multiple occurrences of the same person within one photo
                for prev_face in new_faces_this_photo:
                    sim = calculate_cosine_similarity(embedding, prev_face.embedding)
                    if sim > best_similarity and sim >= THRESHOLD:
                        best_similarity = sim
                        if prev_face.person_id:
                            best_match_person_id = prev_face.person_id

                if not best_match_person_id:
                    # Create a new Person for this unmatched face
                    person_count = Person.query.filter_by(user_id=user_id).count()
                    new_person = Person(name=f"Person {person_count + 1}", user_id=user_id)
                    db.session.add(new_person)
                    db.session.flush()  # To get the new_person.id
                    best_match_person_id = new_person.id

                new_face = Face(
                    photo_id=photo.id,
                    person_id=best_match_person_id,
                    embedding=embedding,
                    bounding_box=bbox
                )
                db.session.add(new_face)
                new_faces_this_photo.append(new_face)

            db.session.commit()
            return f"Processed {len(faces_data)} faces for photo {photo_id}"

        except Exception as e:
            db.session.rollback()
            print(f"Error processing photo {photo_id}: {e}")
            return f"Error processing photo {photo_id}: {str(e)}"
