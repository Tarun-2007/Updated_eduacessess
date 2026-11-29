import api from './api';
export const submissionService = {
  list: () => api.get('/submission-service/submissions').then(r => r.data),
  byStudent: email => api.get(`/submission-service/submissions/student/${encodeURIComponent(email)}`).then(r => r.data),
  create: payload => api.post('/submission-service/submissions', payload).then(r => r.data)
};
