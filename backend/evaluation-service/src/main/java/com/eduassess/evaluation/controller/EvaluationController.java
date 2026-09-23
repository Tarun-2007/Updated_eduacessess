package com.eduassess.evaluation.controller;

import com.eduassess.evaluation.dto.AutoEvaluationRequest;
import com.eduassess.evaluation.entity.Evaluation;
import com.eduassess.evaluation.service.EvaluationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/evaluations")
public class EvaluationController {

    private final EvaluationService evaluationService;

    public EvaluationController(EvaluationService evaluationService) {
        this.evaluationService = evaluationService;
    }

    // Create evaluation
    @PostMapping
    public ResponseEntity<Evaluation> createEvaluation(
            @RequestBody Evaluation evaluation) {

        Evaluation result =
                evaluationService.createEvaluation(evaluation);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(result);
    }
    @PostMapping("/auto")
    public ResponseEntity<Evaluation> autoEvaluate(
            @RequestBody AutoEvaluationRequest request) {

        Evaluation result =
                evaluationService.autoEvaluate(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(result);
    }

    // Get all evaluations
    @GetMapping
    public ResponseEntity<List<Evaluation>> getAllEvaluations() {

        return ResponseEntity.ok(
                evaluationService.getAllEvaluations()
        );
    }

    // Get evaluation by ID
    @GetMapping("/{id}")
    public ResponseEntity<Evaluation> getEvaluationById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                evaluationService.getEvaluationById(id)
        );
    }

    // Get evaluations by student
    @GetMapping("/student/{studentEmail}")
    public ResponseEntity<List<Evaluation>> getByStudent(
            @PathVariable String studentEmail) {

        return ResponseEntity.ok(
                evaluationService
                        .getEvaluationsByStudent(studentEmail)
        );
    }

    // Get evaluations by exam
    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<Evaluation>> getByExam(
            @PathVariable Long examId) {

        return ResponseEntity.ok(
                evaluationService
                        .getEvaluationsByExam(examId)
        );
    }

    // Get evaluation by submission
    @GetMapping("/submission/{submissionId}")
    public ResponseEntity<Evaluation> getBySubmission(
            @PathVariable Long submissionId) {

        return ResponseEntity.ok(
                evaluationService
                        .getEvaluationBySubmission(submissionId)
        );
    }

    // Delete evaluation
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteEvaluation(
            @PathVariable Long id) {

        evaluationService.deleteEvaluation(id);

        return ResponseEntity.ok(
                "Evaluation deleted successfully"
        );
    }
}