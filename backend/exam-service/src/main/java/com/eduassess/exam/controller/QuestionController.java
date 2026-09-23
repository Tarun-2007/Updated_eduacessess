package com.eduassess.exam.controller;

import com.eduassess.exam.entity.Question;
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

    // Create a question for an exam
    @PostMapping("/exams/{examId}/questions")
    public ResponseEntity<Question> createQuestion(
            @PathVariable Long examId,
            @RequestBody Question question) {

        Question createdQuestion =
                questionService.createQuestion(examId, question);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(createdQuestion);
    }

    // Get all questions of an exam
    @GetMapping("/exams/{examId}/questions")
    public ResponseEntity<List<Question>> getQuestionsByExam(
            @PathVariable Long examId) {

        return ResponseEntity.ok(
                questionService.getQuestionsByExam(examId)
        );
    }

    // Get question by ID
    @GetMapping("/questions/{id}")
    public ResponseEntity<Question> getQuestionById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                questionService.getQuestionById(id)
        );
    }

    // Delete question
    @DeleteMapping("/questions/{id}")
    public ResponseEntity<String> deleteQuestion(
            @PathVariable Long id) {

        questionService.deleteQuestion(id);

        return ResponseEntity.ok(
                "Question deleted successfully"
        );
    }
}