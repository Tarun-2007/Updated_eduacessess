import api from './api';
export const examService = {
  list: () => api.get('/exam-service/exams').then(r => r.data),
  getQuestions: id => api.get(`/exam-service/exams/${id}/questions`).then(r => r.data),
  addQuestion: (id, payload) => api.post(`/exam-service/exams/${id}/questions`, payload).then(r => r.data),
  deleteQuestion: id => api.delete(`/exam-service/questions/${id}`),
  create: payload => api.post('/exam-service/exams', payload).then(r => r.data)
};
