import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'albaha-municipality-secret-key-2024'
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'jwt-secret-key-albaha-2024'
    
    # PostgreSQL Database Configuration
    POSTGRES_USER = os.environ.get('POSTGRES_USER') or 'albaha_user'
    POSTGRES_PASSWORD = os.environ.get('POSTGRES_PASSWORD') or 'albaha_password'
    POSTGRES_HOST = os.environ.get('POSTGRES_HOST') or 'localhost'
    POSTGRES_PORT = os.environ.get('POSTGRES_PORT') or '5432'
    POSTGRES_DB = os.environ.get('POSTGRES_DB') or 'albaha_citizen_platform'
    
    SQLALCHEMY_DATABASE_URI = f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # JWT Configuration
    JWT_ACCESS_TOKEN_EXPIRES = False  # Tokens don't expire for demo purposes
    JWT_ALGORITHM = 'HS256'
    
    # File Upload Configuration
    UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'uploads')
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB max file size
    
    # CORS Configuration
    CORS_ORIGINS = ["*"]  # Allow all origins for development

