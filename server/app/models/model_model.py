"""Machine learning model persistence layer"""
from sqlalchemy import Column, String, Float, Integer, DateTime, Text, JSON, Enum
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import enum

Base = declarative_base()

class ModelStatus(str, enum.Enum):
    CREATED = "created"
    TRAINING = "training"
    TRAINED = "trained"
    FAILED = "failed"
    ARCHIVED = "archived"

class MLModel(Base):
    __tablename__ = "ml_models"
    
    id = Column(String(36), primary_key=True, index=True)
    chat_id = Column(String(36), index=True)  # Associated chat/dataset
    name = Column(String(255), index=True)
    algorithm = Column(String(50), index=True)  # random_forest, logistic_regression, svm, xgboost, neural_network
    status = Column(String(20), default=ModelStatus.CREATED.value)
    
    # Model configuration
    selected_features = Column(JSON)  # List of feature names
    hyperparameters = Column(JSON)  # Dictionary of hyperparameters
    
    # Training metrics
    accuracy = Column(Float)
    precision = Column(Float)
    recall = Column(Float)
    f1_score = Column(Float)
    
    # Feature importance and SHAP values
    feature_importance = Column(JSON)  # Dict of feature: importance_score
    shap_values = Column(JSON)  # Dict of feature: shap_value
    
    # Model info
    training_duration = Column(Integer)  # seconds
    sample_size = Column(Integer)  # Number of samples used
    train_test_split = Column(Float, default=0.8)  # Training data percentage
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    trained_at = Column(DateTime)
    
    # Model storage
    model_path = Column(String(255))  # Path to pickled model
    
    # Optional notes
    notes = Column(Text)
