"""Schema definitions for model building API"""
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any
from datetime import datetime
from enum import Enum

class AlgorithmType(str, Enum):
    RANDOM_FOREST = "random_forest"
    LOGISTIC_REGRESSION = "logistic_regression"
    SVM = "svm"
    XGBOOST = "xgboost"
    NEURAL_NETWORK = "neural_network"

class ModelStatus(str, Enum):
    CREATED = "created"
    TRAINING = "training"
    TRAINED = "trained"
    FAILED = "failed"
    ARCHIVED = "archived"

# Request schemas
class TrainModelRequest(BaseModel):
    """Request to train a new model"""
    chat_id: str = Field(..., description="ID of the chat/dataset to train on")
    algorithm: AlgorithmType = Field(..., description="ML algorithm to use")
    selected_features: List[str] = Field(..., description="Features to use in the model")
    hyperparameters: Dict[str, Any] = Field(default={}, description="Model hyperparameters")
    train_test_split: float = Field(default=0.8, ge=0.5, le=0.99, description="Fraction for training data")
    model_name: Optional[str] = Field(None, description="Custom model name")

class UpdateHyperparametersRequest(BaseModel):
    """Request to update model hyperparameters"""
    hyperparameters: Dict[str, Any] = Field(..., description="Updated hyperparameters")

class GetFeaturesRequest(BaseModel):
    """Request to get available features for a dataset"""
    chat_id: str = Field(..., description="Chat ID with the dataset")

# Response schemas
class ModelMetricsResponse(BaseModel):
    """Model performance metrics"""
    accuracy: float = Field(..., description="Overall accuracy (0-1)")
    precision: float = Field(..., description="Precision score (0-1)")
    recall: float = Field(..., description="Recall score (0-1)")
    f1_score: float = Field(..., description="F1 score (0-1)")

class FeatureImportanceResponse(BaseModel):
    """Feature importance data"""
    feature: str
    importance: float
    impact: str  # High, Medium, Low

class ShapValueResponse(BaseModel):
    """SHAP value for interpretation"""
    feature: str
    positive: float  # Positive contribution
    negative: float  # Negative contribution
    net: float  # Net contribution

class TrainingProgressResponse(BaseModel):
    """Real-time training progress"""
    model_id: str
    progress: float = Field(..., ge=0, le=100, description="Progress percentage")
    current_epoch: int
    current_batch: int
    estimated_time: int = Field(..., description="Estimated seconds remaining")
    status: ModelStatus

class ModelResponse(BaseModel):
    """Complete model information"""
    id: str
    chat_id: str
    name: str
    algorithm: AlgorithmType
    status: ModelStatus
    selected_features: List[str]
    hyperparameters: Dict[str, Any]
    metrics: Optional[ModelMetricsResponse] = None
    feature_importance: Optional[List[FeatureImportanceResponse]] = None
    shap_values: Optional[List[ShapValueResponse]] = None
    training_duration: Optional[int] = None
    sample_size: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    trained_at: Optional[datetime] = None

class ModelListResponse(BaseModel):
    """List of models"""
    models: List[ModelResponse]
    total: int

class AlgorithmInfoResponse(BaseModel):
    """Information about available algorithms"""
    value: str
    label: str
    description: str
    hyperparameters: Dict[str, Any]  # Default and range info

class DatasetFeaturesResponse(BaseModel):
    """Available features in a dataset"""
    features: List[Dict[str, Any]]  # [{id, name, type, stats}]
    sample_size: int

class PredictionResponse(BaseModel):
    """Prediction from trained model"""
    prediction: Any
    probability: Optional[float] = None
    confidence: float
    explanation: str
    shap_contribution: Optional[Dict[str, float]] = None
