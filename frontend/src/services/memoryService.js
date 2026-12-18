import { apiRequest } from './api';

export const memoryService = {
  async retainMemory(payload) {
    return apiRequest('/api/memory/retain', {
      method: 'POST',
      body: payload,
    });
  },

  async recallMemory(query, limit = 8) {
    return apiRequest('/api/memory/recall', {
      method: 'POST',
      body: { query, limit },
    });
  },

  async reflectMemory(topic = 'customer feedback trends and recurring issues') {
    return apiRequest('/api/memory/reflect', {
      method: 'POST',
      body: { topic },
    });
  },

  async chatMemory(question, history = []) {
    return apiRequest('/api/memory/chat', {
      method: 'POST',
      body: { question, history },
    });
  },

  async getInsightsOverview() {
    return apiRequest('/api/memory/insights');
  },
};
