package com.exam.question.service;

import com.exam.question.dto.QuestionDtos.QuestionDto;
import com.exam.question.dto.QuestionDtos.QuestionRequest;
import com.exam.question.model.Question;
import com.exam.question.repository.QuestionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class QuestionService {

    private final QuestionRepository repo;

    public QuestionService(QuestionRepository repo) {
        this.repo = repo;
    }

    public QuestionDto create(QuestionRequest r, String createdBy) {
        Question q = new Question();
        q.setCreatedBy(createdBy);
        apply(q, r);
        return QuestionDto.from(repo.save(q));
    }

    public QuestionDto update(Long id, QuestionRequest r) {
        Question q = find(id);
        apply(q, r);
        return QuestionDto.from(repo.save(q));
    }

    public void delete(Long id) {
        repo.delete(find(id));
    }

    public QuestionDto get(Long id) {
        return QuestionDto.from(find(id));
    }

    public List<QuestionDto> search(String subject, Question.Type type, Question.Difficulty difficulty) {
        return repo.search(blankToNull(subject), type, difficulty).stream().map(QuestionDto::from).toList();
    }

    public List<String> subjects() {
        return repo.findSubjects();
    }

    public List<QuestionDto> batch(List<Long> ids) {
        return repo.findAllById(ids == null ? List.of() : ids).stream().map(QuestionDto::from).toList();
    }

    public List<QuestionDto> random(String subject, Question.Type type, Question.Difficulty difficulty, int count) {
        List<Question> pool = new ArrayList<>(repo.search(blankToNull(subject), type, difficulty));
        if (pool.size() < count) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only " + pool.size() + " matching questions available, " + count + " requested");
        }
        Collections.shuffle(pool);
        return pool.subList(0, count).stream().map(QuestionDto::from).toList();
    }

    private Question find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found"));
    }

    private void apply(Question q, QuestionRequest r) {
        if (r.type() == Question.Type.MCQ) {
            if (isBlank(r.optionA()) || isBlank(r.optionB()) || isBlank(r.optionC()) || isBlank(r.optionD())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "MCQ needs options A, B, C and D");
            }
            if (r.correctOption() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "MCQ needs a correctOption");
            }
        } else if (isBlank(r.sampleOutput())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Programming question needs a sampleOutput");
        }
        q.setType(r.type());
        q.setSubject(r.subject().trim());
        q.setTopic(r.topic());
        q.setDifficulty(r.difficulty());
        q.setText(r.text());
        q.setMarks(r.marks());
        boolean mcq = r.type() == Question.Type.MCQ;
        q.setOptionA(mcq ? r.optionA() : null);
        q.setOptionB(mcq ? r.optionB() : null);
        q.setOptionC(mcq ? r.optionC() : null);
        q.setOptionD(mcq ? r.optionD() : null);
        q.setCorrectOption(mcq ? r.correctOption() : null);
        q.setSampleInput(mcq ? null : r.sampleInput());
        q.setSampleOutput(mcq ? null : r.sampleOutput());
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private static String blankToNull(String s) {
        return isBlank(s) ? null : s.trim();
    }
}
