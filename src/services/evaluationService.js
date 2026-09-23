import api from './api';
export const evaluationService = { list: () => api.get('/evaluation-service/evaluations').then(r => r.data) };
