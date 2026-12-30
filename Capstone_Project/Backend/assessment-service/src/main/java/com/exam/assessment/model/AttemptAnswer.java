package com.exam.assessment.model;

import jakarta.persistence.*;

@Entity
@Table(name = "attempt_answers", uniqueConstraints = @UniqueConstraint(columnNames = {"attempt_id", "exam_question_id"}))
public class AttemptAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "attempt_id")
    private Attempt attempt;

    @Column(name = "exam_question_id", nullable = false)
    private Long examQuestionId;

    @Column(name = "selected_option", length = 1)
    private String selectedOption;

    @Column(name = "code_answer", length = 10000)
    private String codeAnswer;

    // Filled in when the attempt is evaluated.
    @Column(name = "question_type", length = 20)
    private String questionType;

    @Column(name = "question_text", length = 4000)
    private String questionText;

    @Column(name = "max_marks")
    private Integer maxMarks;

    @Column(name = "correct_option", length = 1)
    private String correctOption;

    /** Null means "waiting for manual grading". */
    @Column(name = "marks_awarded")
    private Integer marksAwarded;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Attempt getAttempt() { return attempt; }
    public void setAttempt(Attempt attempt) { this.attempt = attempt; }
    public Long getExamQuestionId() { return examQuestionId; }
    public void setExamQuestionId(Long examQuestionId) { this.examQuestionId = examQuestionId; }
    public String getSelectedOption() { return selectedOption; }
    public void setSelectedOption(String selectedOption) { this.selectedOption = selectedOption; }
    public String getCodeAnswer() { return codeAnswer; }
    public void setCodeAnswer(String codeAnswer) { this.codeAnswer = codeAnswer; }
    public String getQuestionType() { return questionType; }
    public void setQuestionType(String questionType) { this.questionType = questionType; }
    public String getQuestionText() { return questionText; }
    public void setQuestionText(String questionText) { this.questionText = questionText; }
    public Integer getMaxMarks() { return maxMarks; }
    public void setMaxMarks(Integer maxMarks) { this.maxMarks = maxMarks; }
    public String getCorrectOption() { return correctOption; }
    public void setCorrectOption(String correctOption) { this.correctOption = correctOption; }
    public Integer getMarksAwarded() { return marksAwarded; }
    public void setMarksAwarded(Integer marksAwarded) { this.marksAwarded = marksAwarded; }
}
