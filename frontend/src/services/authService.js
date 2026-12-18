import { apiRequest, clearToken, setToken } from './api';

export const authService = {
  async signup({ full_name, email, password }) {
    const data = await apiRequest('/api/auth/signup', {
      method: 'POST',
      body: { full_name, email, password },
    });
    if (data?.access_token) {
      setToken(data.access_token, true);
    }
    return data;
  },

  async login({ email, password, remember = true }) {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    if (data?.access_token) {
      setToken(data.access_token, remember);
    }
    return data;
  },

  async forgotPassword({ email, new_password }) {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: { email, new_password },
    });
  },

  async getMe() {
    return apiRequest('/api/auth/me');
  },

  async updateProfile(payload) {
    return apiRequest('/api/auth/profile', {
      method: 'PUT',
      body: payload,
    });
  },

  async updatePassword(payload) {
    return apiRequest('/api/auth/password', {
      method: 'PUT',
      body: payload,
    });
  },

  logout() {
    clearToken();
  },
};
