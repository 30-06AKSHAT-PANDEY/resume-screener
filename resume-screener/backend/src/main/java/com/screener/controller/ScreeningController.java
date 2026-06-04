package com.screener.controller;

import com.screener.model.*;
import com.screener.service.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/screening")
@RequiredArgsConstructor
@Tag(name = "Screening", description = "AI matching, ranking, and interview question generation")
public class ScreeningController {

    private final MatchingService matchingService;
    private final InterviewQuestionService interviewQuestionService;

    @PostMapping("/jobs/{jobId}/screen")
    @Operation(summary = "Run AI screening for a job — ranks all candidates")
    public ResponseEntity<?> screenJob(@PathVariable Long jobId) {
        try {
            List<Match> matches = matchingService.screenCandidatesForJob(jobId);
            return ResponseEntity.ok(Map.of(
                    "message", "Screening complete",
                    "totalCandidates", matches.size(),
                    "matches", matches
            ));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/jobs/{jobId}/rankings")
    @Operation(summary = "Get ranked candidates for a job")
    public ResponseEntity<List<Match>> getRankings(@PathVariable Long jobId) {
        return ResponseEntity.ok(matchingService.getRankedCandidates(jobId));
    }

    @PostMapping("/jobs/{jobId}/candidates/{candidateId}/questions")
    @Operation(summary = "Generate AI interview questions for a candidate + job")
    public ResponseEntity<?> generateQuestions(
            @PathVariable Long jobId,
            @PathVariable Long candidateId) {
        try {
            List<InterviewQuestion> questions =
                    interviewQuestionService.generateQuestions(candidateId, jobId);
            return ResponseEntity.ok(Map.of(
                    "candidateId", candidateId,
                    "jobId", jobId,
                    "questions", questions
            ));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/jobs/{jobId}/candidates/{candidateId}/questions")
    @Operation(summary = "Get existing interview questions")
    public ResponseEntity<List<InterviewQuestion>> getQuestions(
            @PathVariable Long jobId,
            @PathVariable Long candidateId) {
        return ResponseEntity.ok(interviewQuestionService.getQuestions(candidateId, jobId));
    }
}
