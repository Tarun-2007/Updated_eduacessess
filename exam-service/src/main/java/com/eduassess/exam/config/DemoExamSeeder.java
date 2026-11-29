package com.eduassess.exam.config;

import com.eduassess.exam.entity.Exam;
import com.eduassess.exam.entity.Question;
import com.eduassess.exam.repository.ExamRepository;
import com.eduassess.exam.repository.QuestionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@ConditionalOnProperty(name = "demo.seed", havingValue = "true")
public class DemoExamSeeder implements CommandLineRunner {
    private static final String DEMO_TITLE = "EduAssess Reviewer Basics";
    private final ExamRepository examRepository;
    private final QuestionRepository questionRepository;

    public DemoExamSeeder(ExamRepository examRepository, QuestionRepository questionRepository) {
        this.examRepository = examRepository;
        this.questionRepository = questionRepository;
    }

    @Override
    public void run(String... args) {
        if (examRepository.findAll().stream().anyMatch(exam -> DEMO_TITLE.equals(exam.getTitle()))) {
            return;
        }
        Exam exam = examRepository.save(new Exam(
                DEMO_TITLE,
                "A short sample assessment for the EduAssess reviewer demo.",
                "General Knowledge",
                10,
                20));
        questionRepository.saveAll(List.of(
                new Question("Which HTTP method is commonly used to retrieve data?", "GET", "POST", "PATCH", "DELETE", "A", 10, exam),
                new Question("Which database is used by this reviewer demo?", "MongoDB", "PostgreSQL", "Redis", "SQLite", "B", 10, exam)));
    }
}