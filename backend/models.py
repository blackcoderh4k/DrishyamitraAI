from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
import datetime

db = SQLAlchemy()
bcrypt = Bcrypt()

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128))
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

    photos = db.relationship('Photo', backref='owner', lazy=True)
    deliveries = db.relationship('DeliveryHistory', backref='user', lazy=True)

    def set_password(self, password):
        self.password_hash = bcrypt.generate_password_hash(password).decode('utf-8')

    def check_password(self, password):
        return bcrypt.check_password_hash(self.password_hash, password)

class Person(db.Model):
    __tablename__ = 'people'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)  # scoped per user
    name = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

    faces = db.relationship('Face', backref='person', lazy=True)

class Photo(db.Model):
    __tablename__ = 'photos'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    filepath = db.Column(db.String(255), nullable=False)
    event_name = db.Column(db.String(100), nullable=True)
    category = db.Column(db.String(50), default='other')
    uploaded_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

    faces = db.relationship('Face', backref='photo', lazy=True, cascade='all, delete-orphan')

class Face(db.Model):
    __tablename__ = 'faces'
    id = db.Column(db.Integer, primary_key=True)
    photo_id = db.Column(db.Integer, db.ForeignKey('photos.id'), nullable=False)
    person_id = db.Column(db.Integer, db.ForeignKey('people.id'), nullable=True)
    embedding = db.Column(db.JSON, nullable=False)  # Storing as JSON array
    bounding_box = db.Column(db.JSON, nullable=True) # {"x": 10, "y": 10, "w": 100, "h": 100}

class DeliveryHistory(db.Model):
    __tablename__ = 'delivery_history'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    recipient = db.Column(db.String(255), nullable=False) # Email or WhatsApp number
    delivery_type = db.Column(db.String(50), nullable=False) # 'email' or 'whatsapp'
    status = db.Column(db.String(50), default='pending') # 'pending', 'sent', 'failed'
    sent_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)
