import { apiRequest } from './api';

export const actionService = {
  async listActions(params = {}) {
    const qs = new URLSearchParams();
    if (params.priority) qs.set('priority', params.priority);
    if (params.status) qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/actions${query}`);
  },

  async createAction(payload) {
    return apiRequest('/api/actions', {
      method: 'POST',
      body: payload,
    });
  },

  async updateAction(actionId, payload) {
    return apiRequest(`/api/actions/${encodeURIComponent(actionId)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteAction(actionId) {
    return apiRequest(`/api/actions/${encodeURIComponent(actionId)}`, {
      method: 'DELETE',
    });
  },
};
