package com.eduassess.exam.controller;

import com.eduassess.exam.entity.Question;
import com.eduassess.exam.entity.QuestionView;
import com.eduassess.exam.service.QuestionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class QuestionController {
    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    @PostMapping("/exams/{examId}/questions")
    public ResponseEntity<Question> createQuestion(
            @PathVariable Long examId,
            @RequestBody Question question) {
        Question created = questionService.createQuestion(examId, question);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/exams/{examId}/questions")
    public ResponseEntity<List<QuestionView>> getQuestionsByExam(@PathVariable Long examId) {
        return ResponseEntity.ok(questionService.getQuestionsByExam(examId)
                .stream().map(QuestionView::from).toList());
    }

    @GetMapping("/questions/{id}")
    public ResponseEntity<QuestionView> getQuestionById(@PathVariable Long id) {
        return ResponseEntity.ok(QuestionView.from(questionService.getQuestionById(id)));
    }

    @GetMapping("/internal/exams/{examId}/questions")
    public ResponseEntity<List<Question>> getQuestionsForEvaluation(@PathVariable Long examId) {
        return ResponseEntity.ok(questionService.getQuestionsByExam(examId));
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<String> deleteQuestion(@PathVariable Long id) {
        questionService.deleteQuestion(id);
        return ResponseEntity.ok("Question deleted successfully");
    }
}