import api from './api';
export const evaluationService = {
  list: () => api.get('/evaluation-service/evaluations').then(r => r.data),
  byStudent: email => api.get(`/evaluation-service/evaluations/student/${encodeURIComponent(email)}`).then(r => r.data)
};
