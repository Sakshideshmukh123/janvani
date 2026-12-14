import { http } from './client.js';

const data = (promise) => promise.then((res) => res.data);

export const authApi = {
  login: (credentials) => data(http.post('/auth/login', credentials)),
  register: (payload) => data(http.post('/auth/register', payload)),
  me: () => data(http.get('/auth/me')),
  updatePreferences: (payload) => data(http.patch('/auth/me/preferences', payload)),
};

export const metaApi = {
  get: () => data(http.get('/meta')),
};

export const aiApi = {
  analyze: (draft) => data(http.post('/ai/analyze-complaint', draft)),
};

export const complaintApi = {
  create: (formData) => data(http.post('/complaints', formData)),
  list: (params) => data(http.get('/complaints', { params })),
  get: (id) => data(http.get(`/complaints/${id}`)),
  track: (complaintId) => data(http.get(`/complaints/track/${encodeURIComponent(complaintId)}`)),
  updateStatus: (id, payload) => data(http.patch(`/complaints/${id}/status`, payload)),
  assignDepartment: (id, payload) => data(http.patch(`/complaints/${id}/department`, payload)),
  merge: (id, parentId) => data(http.post(`/complaints/${id}/merge`, { parentId })),
  retain: (id) => data(http.post(`/complaints/${id}/retain`)),
};

export const adminApi = {
  dashboard: () => data(http.get('/admin/dashboard')),
  analytics: () => data(http.get('/admin/analytics')),
  complaints: (params) => data(http.get('/admin/complaints', { params })),
  departments: () => data(http.get('/admin/departments')),
  updateDepartment: (id, payload) => data(http.patch(`/admin/departments/${id}`, payload)),
  map: (params) => data(http.get('/admin/map', { params })),
  smsStatus: () => data(http.get('/admin/sms')),
  smsLog: (params) => data(http.get('/admin/sms/log', { params })),
  sendTestSms: () => data(http.post('/admin/sms/test')),
};

export const notificationApi = {
  list: () => data(http.get('/notifications')),
  markAllRead: () => data(http.post('/notifications/read-all')),
};
