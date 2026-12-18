import { apiRequest } from './api';

export const feedbackService = {
  async uploadCsv(file, mapping = null) {
    const formData = new FormData();
    formData.append('file', file);
    if (mapping) {
      formData.append('column_mapping', JSON.stringify(mapping));
    }
    return apiRequest('/api/feedback/upload', {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },

  async listFeedback(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/feedback${query}`);
  },

  async getFeedback(feedbackId) {
    return apiRequest(`/api/feedback/${encodeURIComponent(feedbackId)}`);
  },

  async loadSampleDataset() {
    return apiRequest('/api/feedback/sample', { method: 'POST' });
  },

  async clearAllData(scope = 'all') {
    return apiRequest(`/api/feedback/clear?scope=${encodeURIComponent(scope)}`, {
      method: 'DELETE',
    });
  },
};
