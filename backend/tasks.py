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
        photo = Photo.query.get(photo_id)
        if not photo:
            return f"Photo {photo_id} not found"
            
        # Clean up any existing faces for this photo to make the task idempotent
        existing_photo_faces = Face.query.filter_by(photo_id=photo.id).all()
        for old_face in existing_photo_faces:
            db.session.delete(old_face)
        if existing_photo_faces:
            db.session.commit()
        
        faces_data = extract_faces_and_embeddings(photo.filepath)
        
        if not faces_data:
            return f"No faces detected in photo {photo_id}"

        existing_faces = Face.query.all()

        for face_info in faces_data:
            embedding = face_info['embedding']
            bbox = face_info['bbox']
            
            best_match_person_id = None
            best_similarity = -1
            THRESHOLD = 0.5 # Cosine similarity threshold for Facenet512

            for existing_face in existing_faces:
                sim = calculate_cosine_similarity(embedding, existing_face.embedding)
                if sim > best_similarity and sim >= THRESHOLD:
                    best_similarity = sim
                    if existing_face.person_id:
                        best_match_person_id = existing_face.person_id
            
            if not best_match_person_id:
                # Create a new person if no matching face is found
                person_count = Person.query.count()
                new_person = Person(name=f"Person {person_count + 1}")
                db.session.add(new_person)
                db.session.flush() # To get the new_person.id
                best_match_person_id = new_person.id

            new_face = Face(photo_id=photo.id, person_id=best_match_person_id, embedding=embedding, bounding_box=bbox)
            db.session.add(new_face)
            existing_faces.append(new_face)
            
        db.session.commit()
        return f"Processed {len(faces_data)} faces for photo {photo_id}"
