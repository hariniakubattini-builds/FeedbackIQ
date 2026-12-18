import { apiRequest } from './api';

export const analysisService = {
  async runAnalysis(payload = {}) {
    return apiRequest('/api/analysis/run', {
      method: 'POST',
      body: payload,
    });
  },

  async getResults(params = {}) {
    const qs = new URLSearchParams();
    if (params.dataset_id) qs.set('dataset_id', params.dataset_id);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/analysis/results${query}`);
  },
};
