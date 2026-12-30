package com.exam.exam.model;

import jakarta.persistence.*;

/** Snapshot of a question taken when the exam is created, so later bank edits never change an exam. */
@Entity
@Table(name = "exam_questions")
public class ExamQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exam_id")
    private Exam exam;

    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Column(nullable = false, length = 20)
    private String type;

    @Column(nullable = false, length = 4000)
    private String text;

    @Column(nullable = false)
    private int marks;

    @Column(name = "option_a", length = 500) private String optionA;
    @Column(name = "option_b", length = 500) private String optionB;
    @Column(name = "option_c", length = 500) private String optionC;
    @Column(name = "option_d", length = 500) private String optionD;

    @Column(name = "correct_option", length = 1)
    private String correctOption;

    @Column(name = "sample_input", length = 2000) private String sampleInput;
    @Column(name = "sample_output", length = 2000) private String sampleOutput;

    @Column(nullable = false)
    private int position;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Exam getExam() { return exam; }
    public void setExam(Exam exam) { this.exam = exam; }
    public Long getQuestionId() { return questionId; }
    public void setQuestionId(Long questionId) { this.questionId = questionId; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public int getMarks() { return marks; }
    public void setMarks(int marks) { this.marks = marks; }
    public String getOptionA() { return optionA; }
    public void setOptionA(String optionA) { this.optionA = optionA; }
    public String getOptionB() { return optionB; }
    public void setOptionB(String optionB) { this.optionB = optionB; }
    public String getOptionC() { return optionC; }
    public void setOptionC(String optionC) { this.optionC = optionC; }
    public String getOptionD() { return optionD; }
    public void setOptionD(String optionD) { this.optionD = optionD; }
    public String getCorrectOption() { return correctOption; }
    public void setCorrectOption(String correctOption) { this.correctOption = correctOption; }
    public String getSampleInput() { return sampleInput; }
    public void setSampleInput(String sampleInput) { this.sampleInput = sampleInput; }
    public String getSampleOutput() { return sampleOutput; }
    public void setSampleOutput(String sampleOutput) { this.sampleOutput = sampleOutput; }
    public int getPosition() { return position; }
    public void setPosition(int position) { this.position = position; }
}
