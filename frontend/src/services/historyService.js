import { apiRequest } from './api';

export const historyService = {
  async getSentimentSummary(params = {}) {
    const qs = new URLSearchParams();
    if (params.range) qs.set('range', params.range);
    if (params.source) qs.set('source', params.source);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/sentiment/summary${query}`);
  },

  async getIssues(params = {}) {
    const qs = new URLSearchParams();
    if (params.range) qs.set('range', params.range);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/issues${query}`);
  },

  async getIssueRanking(params = {}) {
    const qs = new URLSearchParams();
    if (params.range) qs.set('range', params.range);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/issues/ranking${query}`);
  },

  async getHistoricalComparison(period = 'month', customStart = '', customEnd = '') {
    const qs = new URLSearchParams({ period });
    if (customStart) qs.set('start_date', customStart);
    if (customEnd) qs.set('end_date', customEnd);
    return apiRequest(`/api/historical/comparison?${qs.toString()}`);
  },

  async getTrends(params = {}) {
    const qs = new URLSearchParams();
    if (params.range) qs.set('range', params.range);
    if (params.filter) qs.set('filter', params.filter);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/trends${query}`);
  },
};
