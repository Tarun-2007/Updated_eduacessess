package com.eduassess.evaluation.service;

import com.eduassess.evaluation.client.ExamClient;
import com.eduassess.evaluation.dto.AutoEvaluationRequest;
import com.eduassess.evaluation.entity.Evaluation;
import com.eduassess.evaluation.repository.EvaluationRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class EvaluationService {

    private final EvaluationRepository evaluationRepository;
    private final ExamClient examClient;
    private final ObjectMapper objectMapper;

    public EvaluationService(
            EvaluationRepository evaluationRepository,
            ExamClient examClient,
            ObjectMapper objectMapper) {

        this.evaluationRepository = evaluationRepository;
        this.examClient = examClient;
        this.objectMapper = objectMapper;
    }

    // ----------------------------------------------------
    // AUTOMATIC EVALUATION
    // ----------------------------------------------------

    public Evaluation autoEvaluate(
            AutoEvaluationRequest request) {

        if (request.getSubmissionId() == null) {
            throw new RuntimeException(
                    "Submission ID is required"
            );
        }

        if (request.getExamId() == null) {
            throw new RuntimeException(
                    "Exam ID is required"
            );
        }

        if (request.getStudentEmail() == null ||
                request.getStudentEmail().isBlank()) {

            throw new RuntimeException(
                    "Student email is required"
            );
        }

        if (request.getAnswers() == null ||
                request.getAnswers().isBlank()) {

            throw new RuntimeException(
                    "Answers are required"
            );
        }

        try {

            // Check whether this submission was already evaluated
            List<Evaluation> existing =
                    evaluationRepository
                            .findBySubmissionId(
                                    request.getSubmissionId()
                            );

            if (!existing.isEmpty()) {
                return existing.get(0);
            }

            // Read student's answers
            Map<String, String> studentAnswers =
                    objectMapper.readValue(
                            request.getAnswers(),
                            new TypeReference<Map<String, String>>() {
                            }
                    );

            // Get questions from Exam Service
            JsonNode questions =
                    examClient.getQuestions(
                            request.getExamId()
                    );

            if (!questions.isArray() ||
                    questions.isEmpty()) {

                throw new RuntimeException(
                        "No questions found for this exam"
                );
            }

            int totalMarks = 0;
            int obtainedMarks = 0;

            // Compare answers
            for (JsonNode question : questions) {

                Long questionId =
                        question.get("id").asLong();

                int marks =
                        question.get("marks").asInt();

                String correctAnswer =
                        question.get("correctAnswer").asText();

                totalMarks += marks;

                String studentAnswer =
                        studentAnswers.get(
                                String.valueOf(questionId)
                        );

                if (studentAnswer != null &&
                        studentAnswer.trim()
                                .equalsIgnoreCase(
                                        correctAnswer.trim()
                                )) {

                    obtainedMarks += marks;
                }
            }

            // Calculate percentage
            double percentage = 0;

            if (totalMarks > 0) {
                percentage =
                        ((double) obtainedMarks
                                / totalMarks) * 100;
            }

            percentage =
                    Math.round(percentage * 100.0)
                            / 100.0;

            // Create evaluation
            Evaluation evaluation =
                    new Evaluation();

            evaluation.setSubmissionId(
                    request.getSubmissionId()
            );

            evaluation.setExamId(
                    request.getExamId()
            );

            evaluation.setStudentEmail(
                    request.getStudentEmail()
            );

            evaluation.setTotalMarks(
                    totalMarks
            );

            evaluation.setObtainedMarks(
                    obtainedMarks
            );

            evaluation.setPercentage(
                    percentage
            );

            evaluation.setStatus(
                    "EVALUATED"
            );

            evaluation.setEvaluatedAt(
                    LocalDateTime.now()
            );

            return evaluationRepository.save(
                    evaluation
            );

        } catch (Exception e) {

            throw new RuntimeException(
                    "Automatic evaluation failed: "
                            + e.getMessage(),
                    e
            );
        }
    }


    // ----------------------------------------------------
    // EXISTING MANUAL EVALUATION
    // ----------------------------------------------------

    public Evaluation createEvaluation(
            Evaluation evaluation) {

        if (evaluation.getTotalMarks() == null ||
                evaluation.getObtainedMarks() == null) {

            throw new RuntimeException(
                    "Total marks and obtained marks are required"
            );
        }

        if (evaluation.getObtainedMarks() < 0 ||
                evaluation.getObtainedMarks()
                        > evaluation.getTotalMarks()) {

            throw new RuntimeException(
                    "Obtained marks must be between 0 and total marks"
            );
        }

        double percentage =
                ((double) evaluation.getObtainedMarks()
                        / evaluation.getTotalMarks())
                        * 100;

        evaluation.setPercentage(
                Math.round(percentage * 100.0) / 100.0
        );

        evaluation.setStatus("EVALUATED");

        evaluation.setEvaluatedAt(
                LocalDateTime.now()
        );

        return evaluationRepository.save(
                evaluation
        );
    }


    // ----------------------------------------------------
    // EXISTING METHODS
    // ----------------------------------------------------

    public List<Evaluation> getAllEvaluations() {
        return evaluationRepository.findAll();
    }

    public Evaluation getEvaluationById(Long id) {

        return evaluationRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Evaluation not found"
                        )
                );
    }

    public List<Evaluation> getEvaluationsByStudent(
            String studentEmail) {

        return evaluationRepository
                .findByStudentEmail(studentEmail);
    }

    public List<Evaluation> getEvaluationsByExam(
            Long examId) {

        return evaluationRepository
                .findByExamId(examId);
    }

    public Evaluation getEvaluationBySubmission(
            Long submissionId) {

        return evaluationRepository
                .findBySubmissionId(submissionId)
                .stream()
                .findFirst()
                .orElseThrow(() ->
                        new RuntimeException(
                                "Evaluation not found for submission"
                        )
                );
    }

    public void deleteEvaluation(Long id) {

        if (!evaluationRepository.existsById(id)) {

            throw new RuntimeException(
                    "Evaluation not found"
            );
        }

        evaluationRepository.deleteById(id);
    }
}