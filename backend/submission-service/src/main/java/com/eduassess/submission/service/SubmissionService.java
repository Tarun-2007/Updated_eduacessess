package com.eduassess.submission.service;

import com.eduassess.submission.client.EvaluationClient;
import com.eduassess.submission.entity.Submission;
import com.eduassess.submission.repository.SubmissionRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final EvaluationClient evaluationClient;

    public SubmissionService(
            SubmissionRepository submissionRepository,
            EvaluationClient evaluationClient) {

        this.submissionRepository = submissionRepository;
        this.evaluationClient = evaluationClient;
    }

    public Submission createSubmission(Submission submission) {

        if (submission.getExamId() == null) {
            throw new RuntimeException("Exam ID is required");
        }

        if (submission.getStudentEmail() == null ||
            submission.getStudentEmail().isBlank()) {
            throw new RuntimeException("Student email is required");
        }

        if (submission.getAnswers() == null ||
            submission.getAnswers().isBlank()) {
            throw new RuntimeException("Answers are required");
        }

        submission.setSubmittedAt(LocalDateTime.now());
        submission.setStatus("SUBMITTED");

        // Save submission first
        Submission savedSubmission =
                submissionRepository.save(submission);

        // Send submission to Evaluation Service
        evaluationClient.sendForEvaluation(savedSubmission);

        return savedSubmission;
    }

    public List<Submission> getAllSubmissions() {
        return submissionRepository.findAll();
    }

    public Submission getSubmissionById(Long id) {
        return submissionRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Submission not found"));
    }

    public List<Submission> getSubmissionsByStudent(
            String studentEmail) {

        return submissionRepository
                .findByStudentEmail(studentEmail);
    }

    public List<Submission> getSubmissionsByExam(Long examId) {

        return submissionRepository
                .findByExamId(examId);
    }

    public void deleteSubmission(Long id) {

        if (!submissionRepository.existsById(id)) {
            throw new RuntimeException("Submission not found");
        }

        submissionRepository.deleteById(id);
    }
}