package com.screener.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screener.model.*;
import com.screener.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class MatchingService {

    private final CandidateRepository candidateRepository;
    private final JobRepository jobRepository;
    private final MatchRepository matchRepository;
    private final PythonBridgeService pythonBridgeService;
    private final ObjectMapper objectMapper;

    // Scoring weights
    private static final double W_SEMANTIC    = 0.40;
    private static final double W_SKILLS      = 0.30;
    private static final double W_EXPERIENCE  = 0.20;
    private static final double W_EDUCATION   = 0.10;

    @Transactional
    public List<Match> screenCandidatesForJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new NoSuchElementException("Job not found: " + jobId));

        // Delete old matches
        matchRepository.deleteByJobId(jobId);

        // Get top candidates via FAISS
        List<Map<String, Object>> faissResults =
                pythonBridgeService.findTopCandidates(job.getDescription(), 50);

        List<Match> matches = new ArrayList<>();

        for (Map<String, Object> result : faissResults) {
            Long candidateId = Long.parseLong(result.get("candidate_id").toString());
            double semanticScore = ((Number) result.get("score")).doubleValue() * 100;

            Candidate candidate = candidateRepository.findByIdWithSkills(candidateId).orElse(null);
            if (candidate == null) continue;

            // Skills overlap
            List<String> requiredSkills = parseRequiredSkills(job.getRequiredSkillsJson());
            List<String> candidateSkills = candidate.getSkills().stream()
                    .map(s -> s.getSkillName().toLowerCase())
                    .toList();

            List<String> matched = requiredSkills.stream()
                    .filter(rs -> candidateSkills.contains(rs.toLowerCase()))
                    .collect(Collectors.toList());
            List<String> missing = requiredSkills.stream()
                    .filter(rs -> !candidateSkills.contains(rs.toLowerCase()))
                    .collect(Collectors.toList());

            double skillsScore = requiredSkills.isEmpty() ? 100.0 :
                    ((double) matched.size() / requiredSkills.size()) * 100;

            // Experience score
            double experienceScore = computeExperienceScore(
                    candidate.getYearsExperience(), job.getMinExperience());

            // Education score
            double educationScore = computeEducationScore(
                    candidate.getEducationLevel(), job.getEducationRequirement());

            // Total score
            double totalScore = (W_SEMANTIC * semanticScore)
                    + (W_SKILLS * skillsScore)
                    + (W_EXPERIENCE * experienceScore)
                    + (W_EDUCATION * educationScore);

            totalScore = Math.min(100, Math.max(0, totalScore));

            Match match = Match.builder()
                    .candidate(candidate)
                    .job(job)
                    .totalScore(Math.round(totalScore * 10.0) / 10.0)
                    .semanticScore(Math.round(semanticScore * 10.0) / 10.0)
                    .skillsScore(Math.round(skillsScore * 10.0) / 10.0)
                    .experienceScore(Math.round(experienceScore * 10.0) / 10.0)
                    .educationScore(Math.round(educationScore * 10.0) / 10.0)
                    .matchedSkillsJson(toJson(matched))
                    .missingSkillsJson(toJson(missing))
                    .build();

            matches.add(match);
        }

        // Rank and save
        matches.sort(Comparator.comparingDouble(Match::getTotalScore).reversed());
        for (int i = 0; i < matches.size(); i++) {
            matches.get(i).setRankPosition(i + 1);
        }

        return matchRepository.saveAll(matches);
    }

    public List<Match> getRankedCandidates(Long jobId) {
        return matchRepository.findByJobIdOrderByScoreDesc(jobId);
    }

    private double computeExperienceScore(Integer candidateExp, Integer requiredExp) {
        if (requiredExp == null || requiredExp == 0) return 100.0;
        if (candidateExp == null) return 40.0;
        if (candidateExp >= requiredExp) return 100.0;
        return Math.max(0, (double) candidateExp / requiredExp * 100);
    }

    private double computeEducationScore(String candidateEdu, String requiredEdu) {
        if (requiredEdu == null || requiredEdu.isBlank()) return 100.0;
        if (candidateEdu == null) return 50.0;
        Map<String, Integer> rank = Map.of(
                "high school", 1, "associate", 2, "bachelor", 3,
                "master", 4, "phd", 5, "doctorate", 5
        );
        int cRank = rank.entrySet().stream()
                .filter(e -> candidateEdu.toLowerCase().contains(e.getKey()))
                .mapToInt(Map.Entry::getValue).max().orElse(0);
        int rRank = rank.entrySet().stream()
                .filter(e -> requiredEdu.toLowerCase().contains(e.getKey()))
                .mapToInt(Map.Entry::getValue).max().orElse(0);
        return cRank >= rRank ? 100.0 : 60.0;
    }

    @SuppressWarnings("unchecked")
    private List<String> parseRequiredSkills(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, List.class);
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (JsonProcessingException e) {
            return "[]";
        }
    }
}
