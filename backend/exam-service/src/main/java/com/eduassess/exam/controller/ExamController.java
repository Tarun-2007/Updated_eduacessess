package com.eduassess.exam.controller;

import com.eduassess.exam.entity.Exam;
import com.eduassess.exam.service.ExamService;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/exams")
public class ExamController {
	
	private final ExamService examService;
	public ExamController(ExamService examService) {
		this.examService = examService;
	}
	@PostMapping
	public ResponseEntity<Exam> createExam(@RequestBody Exam exam){
		Exam createdExam = examService.createExam(exam);
		return ResponseEntity.status(HttpStatus.CREATED).body(createdExam);
	}
	@GetMapping
	public ResponseEntity<List<Exam>> getAllExams(){
		return ResponseEntity.ok(
				examService.getAllExams());
	}
	@GetMapping("/{id}")
	public ResponseEntity<Exam> getExamById(@PathVariable Long id){
		return ResponseEntity.ok(examService.GetExamByID(id));
	}
	@DeleteMapping("/{id}")
	public ResponseEntity<String> deleteExam(@PathVariable Long id){
		examService.deleteExam(id);
		return ResponseEntity.ok("Exam deleted successfully");
	}
	

}
