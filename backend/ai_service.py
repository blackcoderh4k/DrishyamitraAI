import os
os.environ['TF_USE_LEGACY_KERAS'] = '1'
import numpy as np

from deepface import DeepFace
def extract_faces_and_embeddings(img_path):
    """
    Returns a list of dicts: {'embedding': [float, ...], 'bbox': {'x': int, 'y': int, 'w': int, 'h': int}}
    Using RetinaFace for detection and Facenet512 for recognition/embedding.
    """
    try:
        # enforce_detection=False so it doesn't crash if no face is found
        results = DeepFace.represent(img_path, model_name="Facenet512", detector_backend="retinaface", enforce_detection=False)
        faces_data = []
        for res in results:
            embedding = res.get('embedding')
            region = res.get('facial_area')
            bbox = None
            if region:
                bbox = {"x": region.get('x'), "y": region.get('y'), "w": region.get('w'), "h": region.get('h')}
            # If there's an embedding and it's valid, add it
            if embedding and len(embedding) > 0:
                faces_data.append({"embedding": embedding, "bbox": bbox})
        return faces_data
    except Exception as e:
        print(f"Error extracting faces: {e}")
        return []

def calculate_cosine_similarity(emb1, emb2):
    a = np.array(emb1)
    b = np.array(emb2)
    if np.linalg.norm(a) == 0 or np.linalg.norm(b) == 0:
        return 0.0
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))
