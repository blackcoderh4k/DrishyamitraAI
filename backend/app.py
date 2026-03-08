import os
from flask import Flask, jsonify
from flask_cors import CORS
from models import db, bcrypt
from auth import auth_bp
from routes_photo import photo_bp

def create_app():
    app = Flask(__name__)
    CORS(app)

    # Configuration
    # Local fallback to sqlite if running completely manual
    import platform
    
    # In docker, FORCE_LOCAL is not set, so it should default to postgresql.  
    # To fix the Windows overriding bug, we explicitly check for DOCKER environment.
    is_docker = os.environ.get('IS_DOCKER', 'false').lower() == 'true'
    
    if is_docker:
        app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'postgresql://drishyamitra:password@db:5432/drishyamitradb')
    else:
        # Fallback for manual python app.py execution on Windows
        app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///drishyamitra.db'
        
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET'] = os.environ.get('JWT_SECRET', 'supersecretjwtkey')
    
    # Initialize extensions
    db.init_app(app)
    bcrypt.init_app(app)

    # Register blueprints
    from routes_chat import chat_bp
    from routes_people import people_bp
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(photo_bp, url_prefix='/api/photos')
    app.register_blueprint(chat_bp, url_prefix='/api/chat')
    app.register_blueprint(people_bp, url_prefix='/api/people')

    @app.route('/health', methods=['GET'])
    def health_check():
        return jsonify({"status": "healthy"}), 200

    # Ensure tables are created
    with app.app_context():
        db.create_all()

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, host='0.0.0.0', port=5000)
