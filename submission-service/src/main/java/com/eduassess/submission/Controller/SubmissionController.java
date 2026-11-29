package com.eduassess.submission.Controller;

import com.eduassess.submission.entity.Submission;
import com.eduassess.submission.service.SubmissionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/submissions")
public class SubmissionController {
    private final SubmissionService submissionService;

    public SubmissionController(SubmissionService submissionService) {
        this.submissionService = submissionService;
    }

    @PostMapping
    public ResponseEntity<Submission> createSubmission(
            @RequestBody Submission submission,
            @RequestHeader("X-Authenticated-Email") String authenticatedEmail) {
        submission.setStudentEmail(authenticatedEmail);
        Submission result = submissionService.createSubmission(submission);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @GetMapping
    public ResponseEntity<List<Submission>> getAllSubmissions() {
        return ResponseEntity.ok(submissionService.getAllSubmissions());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Submission> getSubmissionById(@PathVariable Long id) {
        return ResponseEntity.ok(submissionService.getSubmissionById(id));
    }

    @GetMapping("/student/{studentEmail}")
    public ResponseEntity<List<Submission>> getByStudent(@PathVariable String studentEmail) {
        return ResponseEntity.ok(submissionService.getSubmissionsByStudent(studentEmail));
    }

    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<Submission>> getByExam(@PathVariable Long examId) {
        return ResponseEntity.ok(submissionService.getSubmissionsByExam(examId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteSubmission(@PathVariable Long id) {
        submissionService.deleteSubmission(id);
        return ResponseEntity.ok("Submission deleted successfully");
    }
}