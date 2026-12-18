import { apiRequest } from './api';

export const dashboardService = {
  async getSummary(params = {}) {
    const qs = new URLSearchParams();
    if (params.range) qs.set('range', params.range);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/dashboard/summary${query}`);
  },
};
