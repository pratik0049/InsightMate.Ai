import api from './axios';

/**
 * Model Training Service
 * Handles communication with backend ML model training API
 */

export const modelService = {
  // Get available algorithms
  getAlgorithms: async () => {
    try {
      const response = await api.get('/api/models/algorithms');
      return response.data.algorithms;
    } catch (error) {
      console.error('Error fetching algorithms:', error);
      throw error;
    }
  },

  // Get algorithm info
  getAlgorithmInfo: async (algorithmName) => {
    try {
      const response = await api.get(`/api/models/algorithms/${algorithmName}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching algorithm info for ${algorithmName}:`, error);
      throw error;
    }
  },

  // Get available features for a dataset
  getDatasetFeatures: async (chatId) => {
    try {
      const response = await api.post(`/api/models/dataset/${chatId}/features`);
      return response.data;
    } catch (error) {
      console.error('Error fetching dataset features:', error);
      throw error;
    }
  },

  // Train a new model
  trainModel: async (chatId, algorithm, features, hyperparameters, trainTestSplit = 0.8) => {
    try {
      const response = await api.post('/api/models/train', {
        chat_id: chatId,
        algorithm,
        selected_features: features,
        hyperparameters,
        train_test_split: trainTestSplit,
        model_name: `Model_${Date.now()}`
      });
      return response.data;
    } catch (error) {
      console.error('Error training model:', error);
      throw error;
    }
  },

  // Get model info
  getModel: async (modelId) => {
    try {
      const response = await api.get(`/api/models/models/${modelId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching model:', error);
      throw error;
    }
  },

  // List all models
  listModels: async (chatId = null) => {
    try {
      const response = await api.get('/api/models/models', {
        params: chatId ? { chat_id: chatId } : {}
      });
      return response.data;
    } catch (error) {
      console.error('Error listing models:', error);
      throw error;
    }
  },

  // Make a prediction
  predict: async (modelId, inputData) => {
    try {
      const response = await api.post(`/api/models/models/${modelId}/predict`, inputData);
      return response.data;
    } catch (error) {
      console.error('Error making prediction:', error);
      throw error;
    }
  }
};

export default modelService;
