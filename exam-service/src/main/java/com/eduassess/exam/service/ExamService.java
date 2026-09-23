package com.eduassess.exam.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.eduassess.exam.entity.Exam;
import com.eduassess.exam.repository.ExamRepository;

@Service
public class ExamService {
	private final ExamRepository examRepository;
	
	public ExamService(ExamRepository examRepository)  {
			this.examRepository= examRepository;
		}
	public Exam createExam(Exam exam) {
		return examRepository.save(exam);
	}
	public List<Exam> getAllExams(){
		return examRepository.findAll();
	}
	public Exam GetExamByID(Long id) {
		return examRepository.findById(id).orElseThrow(()-> new RuntimeException("Exam not found"));
		
	}
	public void deleteExam(Long id) {
		examRepository.deleteById(id);
	}
	}
	


