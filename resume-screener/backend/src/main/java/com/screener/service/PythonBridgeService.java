package com.screener.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class PythonBridgeService {

    @Value("${app.python.bridge.url:http://localhost:5001}")
    private String bridgeUrl;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public List<String> extractSkills(String resumeText) {
        try {
            Map<String, Object> body = Map.of("text", resumeText);
            ResponseEntity<JsonNode> resp = post("/extract-skills", body);
            JsonNode node = resp.getBody();
            if (node != null && node.has("skills")) {
                List<String> skills = new ArrayList<>();
                node.get("skills").forEach(s -> skills.add(s.asText()));
                return skills;
            }
        } catch (Exception e) {
            log.error("Skill extraction failed: {}", e.getMessage());
        }
        return Collections.emptyList();
    }

    public Map<String, Object> extractStructured(String resumeText) {
        try {
            Map<String, Object> body = Map.of("text", resumeText);
            ResponseEntity<JsonNode> resp = post("/extract-structured", body);
            JsonNode node = resp.getBody();
            if (node != null) {
                return objectMapper.convertValue(node, Map.class);
            }
        } catch (Exception e) {
            log.error("Structured extraction failed: {}", e.getMessage());
        }
        return Collections.emptyMap();
    }

    public void indexCandidate(Long candidateId, String resumeText) {
        try {
            Map<String, Object> body = Map.of(
                    "candidate_id", candidateId,
                    "text", resumeText
            );
            post("/index-candidate", body);
            log.info("Indexed candidate {} in FAISS", candidateId);
        } catch (Exception e) {
            log.error("FAISS indexing failed for candidate {}: {}", candidateId, e.getMessage());
        }
    }

    public List<Map<String, Object>> findTopCandidates(String jobDescription, int topK) {
        try {
            Map<String, Object> body = Map.of(
                    "job_description", jobDescription,
                    "top_k", topK
            );
            ResponseEntity<JsonNode> resp = post("/search-candidates", body);
            JsonNode node = resp.getBody();
            if (node != null && node.has("results")) {
                List<Map<String, Object>> results = new ArrayList<>();
                node.get("results").forEach(r ->
                        results.add(objectMapper.convertValue(r, Map.class)));
                return results;
            }
        } catch (Exception e) {
            log.error("FAISS search failed: {}", e.getMessage());
        }
        return Collections.emptyList();
    }

    public double computeSemanticSimilarity(String text1, String text2) {
        try {
            Map<String, Object> body = Map.of("text1", text1, "text2", text2);
            ResponseEntity<JsonNode> resp = post("/similarity", body);
            JsonNode node = resp.getBody();
            if (node != null && node.has("score")) {
                return node.get("score").asDouble();
            }
        } catch (Exception e) {
            log.error("Similarity computation failed: {}", e.getMessage());
        }
        return 0.0;
    }

    public List<Map<String, Object>> generateInterviewQuestions(
            String resumeText, String jobDescription, String candidateName, int count) {
        try {
            Map<String, Object> body = Map.of(
                    "resume_text", resumeText,
                    "job_description", jobDescription,
                    "candidate_name", candidateName != null ? candidateName : "Candidate",
                    "count", count
            );
            ResponseEntity<JsonNode> resp = post("/generate-questions", body);
            JsonNode node = resp.getBody();
            if (node != null && node.has("questions")) {
                List<Map<String, Object>> questions = new ArrayList<>();
                node.get("questions").forEach(q ->
                        questions.add(objectMapper.convertValue(q, Map.class)));
                return questions;
            }
        } catch (Exception e) {
            log.error("Question generation failed: {}", e.getMessage());
        }
        return Collections.emptyList();
    }

    private ResponseEntity<JsonNode> post(String path, Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Object> entity = new HttpEntity<>(body, headers);
        return restTemplate.exchange(
                bridgeUrl + path, HttpMethod.POST, entity, JsonNode.class);
    }
}
