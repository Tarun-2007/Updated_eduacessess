package com.eduassess.exam.service;

import com.eduassess.exam.entity.Exam;
import com.eduassess.exam.entity.Question;
import com.eduassess.exam.repository.ExamRepository;
import com.eduassess.exam.repository.QuestionRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final ExamRepository examRepository;

    public QuestionService(QuestionRepository questionRepository,
                           ExamRepository examRepository) {
        this.questionRepository = questionRepository;
        this.examRepository = examRepository;
    }

    // Create question for an exam
    public Question createQuestion(Long examId, Question question) {

        Exam exam = examRepository.findById(examId)
                .orElseThrow(() ->
                        new RuntimeException("Exam not found"));

        question.setExam(exam);

        return questionRepository.save(question);
    }

    // Get all questions for an exam
    public List<Question> getQuestionsByExam(Long examId) {

        if (!examRepository.existsById(examId)) {
            throw new RuntimeException("Exam not found");
        }

        return questionRepository.findByExamId(examId);
    }

    // Get question by ID
    public Question getQuestionById(Long id) {

        return questionRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Question not found"));
    }

    // Delete question
    public void deleteQuestion(Long id) {

        if (!questionRepository.existsById(id)) {
            throw new RuntimeException("Question not found");
        }

        questionRepository.deleteById(id);
    }
}