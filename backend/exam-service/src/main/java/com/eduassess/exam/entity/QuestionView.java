package com.eduassess.exam.entity;

public record QuestionView(
        Long id,
        String questionText,
        String optionA,
        String optionB,
        String optionC,
        String optionD,
        Integer marks
) {
    public static QuestionView from(Question question) {
        return new QuestionView(
                question.getId(),
                question.getQuestionText(),
                question.getOptionA(),
                question.getOptionB(),
                question.getOptionC(),
                question.getOptionD(),
                question.getMarks()
        );
    }
}