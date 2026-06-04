package com.screener.service;

import com.screener.model.*;
import com.screener.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class InterviewQuestionService {

    private final InterviewQuestionRepository questionRepository;
    private final CandidateRepository candidateRepository;
    private final JobRepository jobRepository;
    private final PythonBridgeService pythonBridgeService;

    @Transactional
    public List<InterviewQuestion> generateQuestions(Long candidateId, Long jobId) {
        Candidate candidate = candidateRepository.findByIdWithSkills(candidateId)
                .orElseThrow(() -> new NoSuchElementException("Candidate not found: " + candidateId));
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new NoSuchElementException("Job not found: " + jobId));

        // Check cache
        List<InterviewQuestion> existing =
                questionRepository.findByCandidateIdAndJobId(candidateId, jobId);
        if (!existing.isEmpty()) return existing;

        // Generate via Python bridge (LangChain + LLM)
        List<Map<String, Object>> generated = pythonBridgeService.generateInterviewQuestions(
                candidate.getRawText(),
                job.getDescription(),
                candidate.getName(),
                10
        );

        List<InterviewQuestion> questions = generated.stream().map(q -> {
            String text = q.getOrDefault("question", "").toString();
            String category = q.getOrDefault("category", "general").toString();
            Object diff = q.getOrDefault("difficulty", 3);
            return InterviewQuestion.builder()
                    .candidate(candidate)
                    .job(job)
                    .question(text)
                    .category(category)
                    .difficulty(diff instanceof Number n ? n.intValue() : 3)
                    .build();
        }).filter(q -> !q.getQuestion().isBlank()).toList();

        return questionRepository.saveAll(questions);
    }

    public List<InterviewQuestion> getQuestions(Long candidateId, Long jobId) {
        return questionRepository.findByCandidateIdAndJobId(candidateId, jobId);
    }
}
