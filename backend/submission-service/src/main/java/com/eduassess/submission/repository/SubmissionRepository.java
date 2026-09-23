package com.eduassess.submission.repository;

import com.eduassess.submission.entity.Submission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    List<Submission> findByStudentEmail(String studentEmail);

    List<Submission> findByExamId(Long examId);
}