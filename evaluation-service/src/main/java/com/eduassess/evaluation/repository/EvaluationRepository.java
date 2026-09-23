package com.eduassess.evaluation.repository;

import com.eduassess.evaluation.entity.Evaluation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EvaluationRepository extends JpaRepository<Evaluation, Long> {

    List<Evaluation> findByStudentEmail(String studentEmail);

    List<Evaluation> findByExamId(Long examId);

    List<Evaluation> findBySubmissionId(Long submissionId);
}