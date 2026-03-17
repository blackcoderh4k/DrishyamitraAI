import os
os.environ['TF_USE_LEGACY_KERAS'] = '1'
import numpy as np
from PIL import Image, ExifTags

from deepface import DeepFace


def _fix_exif_orientation(img_path):
    """
    Rotate the image on disk based on EXIF Orientation tag.
    Many phone photos are stored rotated; this ensures DeepFace
    sees them upright for better detection accuracy.
    """
    try:
        img = Image.open(img_path)
        exif = img._getexif()
        if not exif:
            return
        orientation_key = None
        for k, v in ExifTags.TAGS.items():
            if v == 'Orientation':
                orientation_key = k
                break
        if orientation_key and orientation_key in exif:
            orientation = exif[orientation_key]
            rotations = {3: 180, 6: 270, 8: 90}
            if orientation in rotations:
                img = img.rotate(rotations[orientation], expand=True)
                img.save(img_path)
    except Exception:
        pass  # If EXIF parsing fails, proceed with the original image


def extract_faces_and_embeddings(img_path):
    """
    Returns a list of dicts: {'embedding': [float, ...], 'bbox': {'x': int, 'y': int, 'w': int, 'h': int}, 'confidence': float}
    Uses RetinaFace for detection and Facenet512 for recognition/embedding.
    Includes confidence filtering and minimum face size checks for Google-Photos-level accuracy.
    """
    # Step 1: Fix EXIF orientation so rotated photos are handled correctly
    _fix_exif_orientation(img_path)

    try:
        # enforce_detection=False so it doesn't crash if no face is found
        results = DeepFace.represent(
            img_path,
            model_name="Facenet512",
            detector_backend="retinaface",
            enforce_detection=False
        )

        faces_data = []
        for res in results:
            embedding = res.get('embedding')
            region = res.get('facial_area')
            confidence = res.get('face_confidence', 0)

            # Filter 1: Skip low-confidence detections (noise, background objects, anime)
            if confidence < 0.90:
                print(f"  Skipping low-confidence face ({confidence:.2f})")
                continue

            bbox = None
            if region:
                bbox = {
                    "x": region.get('x'),
                    "y": region.get('y'),
                    "w": region.get('w'),
                    "h": region.get('h')
                }

                # Filter 2: Skip tiny faces (< 40x40 px) — too small for reliable embeddings
                w = region.get('w', 0)
                h = region.get('h', 0)
                if w < 40 or h < 40:
                    print(f"  Skipping tiny face ({w}x{h})")
                    continue

            # Filter 3: Validate the embedding vector
            if embedding and len(embedding) > 0:
                faces_data.append({
                    "embedding": embedding,
                    "bbox": bbox,
                    "confidence": confidence
                })

        return faces_data

    except Exception as e:
        print(f"Error extracting faces: {e}")
        return []


def calculate_cosine_similarity(emb1, emb2):
    a = np.array(emb1)
    b = np.array(emb2)
    if np.linalg.norm(a) == 0 or np.linalg.norm(b) == 0:
        return 0.0
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))
