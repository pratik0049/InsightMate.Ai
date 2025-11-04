"""API routes for model building and ML functionality"""
from fastapi import APIRouter, HTTPException, Query
from app.services.model_service import model_service, MODEL_STORE_DIR
from app.schemas.model_schemas import (
    TrainModelRequest,
    ModelResponse,
    AlgorithmInfoResponse,
    DatasetFeaturesResponse,
    PredictionResponse,
    UpdateHyperparametersRequest,
    TrainingProgressResponse,
    ModelStatus
)
from app.services.chat_service import get_chat_history, chat_data
import logging
import uuid
from datetime import datetime
from typing import Dict, List, Any

logger = logging.getLogger(__name__)

# In-memory model tracking
active_models: Dict[str, Dict[str, Any]] = {}
trained_models: Dict[str, Dict[str, Any]] = {}

router = APIRouter(tags=["models"])

# ============================================
# Algorithm Information Endpoints
# ============================================

@router.get("/algorithms")
async def get_available_algorithms() -> Dict[str, List[AlgorithmInfoResponse]]:
    """Get all available ML algorithms"""
    try:
        algorithms = []
        for algo_name in ["random_forest", "logistic_regression", "svm", "xgboost", "neural_network"]:
            info = model_service.get_algorithm_info(algo_name)
            algorithms.append(AlgorithmInfoResponse(
                value=algo_name,
                label=algo_name.replace("_", " ").title(),
                description=_get_algorithm_description(algo_name),
                hyperparameters=info["hyperparameters"]
            ))
        return {"algorithms": algorithms}
    except Exception as e:
        logger.exception(f"Error fetching algorithms: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/algorithms/{algorithm_name}")
async def get_algorithm_info(algorithm_name: str) -> AlgorithmInfoResponse:
    """Get information about a specific algorithm"""
    try:
        info = model_service.get_algorithm_info(algorithm_name)
        return AlgorithmInfoResponse(
            value=algorithm_name,
            label=algorithm_name.replace("_", " ").title(),
            description=_get_algorithm_description(algorithm_name),
            hyperparameters=info["hyperparameters"]
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception(f"Error fetching algorithm info: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================
# Dataset Features Endpoints
# ============================================

@router.post("/dataset/{chat_id}/features")
async def get_dataset_features(chat_id: str) -> DatasetFeaturesResponse:
    """Get available features from a dataset in a chat"""
    try:
        # Get chat data
        if chat_id not in chat_data:
            raise HTTPException(status_code=404, detail="Chat not found")
        
        df = chat_data[chat_id].get("df")
        if df is None:
            raise HTTPException(status_code=400, detail="No dataset loaded in this chat")
        
        # Extract features information
        features = []
        for col in df.columns:
            dtype = df[col].dtype
            if dtype in ['int64', 'float64']:
                feature_type = 'numeric'
                stats = {
                    'min': float(df[col].min()),
                    'max': float(df[col].max()),
                    'mean': float(df[col].mean()),
                    'std': float(df[col].std())
                }
            else:
                feature_type = 'categorical'
                stats = {
                    'unique_values': int(df[col].nunique()),
                    'top_values': df[col].value_counts().head(5).to_dict()
                }
            
            importance = _estimate_feature_importance(df, col)
            
            features.append({
                'id': col.lower().replace(' ', '_'),
                'name': col,
                'type': feature_type,
                'importance': importance,
                'stats': stats
            })
        
        return DatasetFeaturesResponse(
            features=sorted(features, key=lambda x: x['importance'], reverse=True),
            sample_size=len(df)
        )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error fetching features: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================
# Model Training Endpoints
# ============================================

@router.post("/train")
async def train_model(request: TrainModelRequest) -> ModelResponse:
    """Start training a new ML model"""
    try:
        # Get chat data
        if request.chat_id not in chat_data:
            raise HTTPException(status_code=404, detail="Chat not found")
        
        df = chat_data[request.chat_id].get("df")
        if df is None:
            raise HTTPException(status_code=400, detail="No dataset loaded in this chat")
        
        # Generate model ID
        model_id = str(uuid.uuid4())
        
        # Store model metadata
        active_models[model_id] = {
            'status': 'training',
            'progress': 0,
            'chat_id': request.chat_id,
            'algorithm': request.algorithm,
            'features': request.selected_features,
            'hyperparameters': request.hyperparameters,
            'created_at': datetime.utcnow()
        }
        
        try:
            # Train model
            logger.info(f"Starting training for model {model_id} with {request.algorithm}")
            model, results = model_service.train_model(
                df=df,
                algorithm=request.algorithm,
                features=request.selected_features,
                hyperparameters=request.hyperparameters,
                train_test_split_ratio=request.train_test_split
            )
            
            # Save model
            model_path = model_service.save_model(model_id, model)
            
            # Store trained model info
            trained_models[model_id] = {
                'model': model,
                'model_path': model_path,
                'metadata': results.get('metadata', {}),
                'trained_at': datetime.utcnow()
            }
            
            # Update progress
            active_models[model_id]['status'] = 'trained'
            active_models[model_id]['progress'] = 100
            active_models[model_id].update(results)
            
            logger.info(f"Model {model_id} trained successfully - Accuracy: {results['metrics']['accuracy']:.3f}")
            
            # Build response
            return ModelResponse(
                id=model_id,
                chat_id=request.chat_id,
                name=request.model_name or f"Model_{model_id[:8]}",
                algorithm=request.algorithm,
                status=ModelStatus.TRAINED,
                selected_features=request.selected_features,
                hyperparameters=request.hyperparameters,
                metrics=results['metrics'],
                feature_importance=results['feature_importance'],
                shap_values=results.get('shap_values'),
                training_duration=None,
                sample_size=results.get('sample_size'),
                created_at=active_models[model_id]['created_at'],
                updated_at=datetime.utcnow(),
                trained_at=datetime.utcnow()
            )
        
        except Exception as e:
            active_models[model_id]['status'] = 'failed'
            logger.exception(f"Model training failed: {e}")
            raise HTTPException(status_code=500, detail=f"Training failed: {str(e)}")
    
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error in train_model: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/models/{model_id}")
async def get_model(model_id: str) -> ModelResponse:
    """Get trained model information"""
    try:
        if model_id not in active_models:
            raise HTTPException(status_code=404, detail="Model not found")
        
        model_info = active_models[model_id]
        return ModelResponse(
            id=model_id,
            chat_id=model_info['chat_id'],
            name=f"Model_{model_id[:8]}",
            algorithm=model_info['algorithm'],
            status=model_info['status'],
            selected_features=model_info['features'],
            hyperparameters=model_info['hyperparameters'],
            metrics=model_info.get('metrics'),
            feature_importance=model_info.get('feature_importance'),
            shap_values=model_info.get('shap_values'),
            created_at=model_info['created_at'],
            updated_at=datetime.utcnow()
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error fetching model: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/models")
async def list_models(chat_id: str = Query(None)) -> Dict[str, List]:
    """List all trained models"""
    try:
        models = []
        for model_id, model_info in active_models.items():
            if chat_id is None or model_info.get('chat_id') == chat_id:
                models.append(ModelResponse(
                    id=model_id,
                    chat_id=model_info['chat_id'],
                    name=f"Model_{model_id[:8]}",
                    algorithm=model_info['algorithm'],
                    status=model_info['status'],
                    selected_features=model_info['features'],
                    hyperparameters=model_info['hyperparameters'],
                    metrics=model_info.get('metrics'),
                    created_at=model_info['created_at'],
                    updated_at=datetime.utcnow()
                ))
        
        return {
            'models': models,
            'total': len(models)
        }
    except Exception as e:
        logger.exception(f"Error listing models: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================
# Prediction Endpoints
# ============================================

@router.post("/models/{model_id}/predict")
async def make_prediction(model_id: str, data: Dict[str, Any]) -> PredictionResponse:
    """Make a prediction with a trained model"""
    try:
        if model_id not in trained_models:
            raise HTTPException(status_code=404, detail="Model not found or not trained")
        
        model_info = trained_models[model_id]
        model = model_info['model']
        metadata = model_info['metadata']
        
        # Make prediction
        result = model_service.predict(model, data, metadata)
        
        return PredictionResponse(
            prediction=result['prediction'],
            probability=result.get('confidence'),
            confidence=result.get('confidence', 0.5),
            explanation=_generate_prediction_explanation(result),
            shap_contribution=None
        )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error making prediction: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================
# Helper Functions
# ============================================

def _get_algorithm_description(algorithm: str) -> str:
    """Get description of algorithm"""
    descriptions = {
        "random_forest": "Ensemble method combining multiple decision trees for robust predictions",
        "logistic_regression": "Linear classification model suitable for binary and multiclass problems",
        "svm": "Support Vector Machine for high-dimensional data with complex decision boundaries",
        "xgboost": "Gradient boosting framework for high-performance predictions",
        "neural_network": "Deep learning model with multiple layers for complex patterns"
    }
    return descriptions.get(algorithm, "Machine learning algorithm")

def _estimate_feature_importance(df, column: str) -> float:
    """Estimate feature importance (simplified)"""
    # This is a placeholder - in production, you'd use proper feature importance calculations
    try:
        if df[column].dtype in ['int64', 'float64']:
            return float(min(1.0, abs(df[column].corr(df.select_dtypes(include=['int64', 'float64']).mean(axis=1)))))
        else:
            return float(0.5)
    except:
        return 0.5

def _generate_prediction_explanation(result: Dict) -> str:
    """Generate human-readable prediction explanation"""
    pred = result['prediction']
    conf = result['confidence']
    
    confidence_level = "high" if conf > 0.8 else "medium" if conf > 0.6 else "low"
    
    return (
        f"The model predicts class {pred} with {confidence_level} confidence "
        f"({conf*100:.1f}% probability). "
        f"This prediction is based on the learned patterns from the training data."
    )
