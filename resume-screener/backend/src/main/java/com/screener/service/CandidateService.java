package com.screener.service;

import com.screener.model.Candidate;
import com.screener.model.CandidateSkill;
import com.screener.repository.CandidateRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class CandidateService {

    private final CandidateRepository candidateRepository;
    private final ResumeParserService parserService;
    private final FileStorageService fileStorageService;
    private final PythonBridgeService pythonBridgeService;

    @Transactional
    public Candidate uploadResume(MultipartFile file, String name, String email, String phone) throws IOException {
        // Extract text
        String rawText = parserService.extractText(file);

        // Store file
        String filePath = fileStorageService.store(file);

        // Build candidate
        Candidate candidate = Candidate.builder()
                .name(name)
                .email(email)
                .phone(phone)
                .resumeFilePath(filePath)
                .originalFilename(file.getOriginalFilename())
                .rawText(rawText)
                .yearsExperience(parserService.extractYearsExperience(rawText))
                .build();

        candidate = candidateRepository.save(candidate);

        // Async: extract skills + index in FAISS
        processResumeAsync(candidate.getId(), rawText);

        return candidate;
    }

    @Async
    public void processResumeAsync(Long candidateId, String rawText) {
        try {
            Candidate candidate = candidateRepository.findById(candidateId).orElseThrow();

            // Extract skills via Python bridge (LangChain)
            List<String> skills = pythonBridgeService.extractSkills(rawText);
            List<CandidateSkill> skillEntities = skills.stream()
                    .map(s -> CandidateSkill.builder()
                            .candidate(candidate)
                            .skillName(s)
                            .confidenceScore(1.0)
                            .build())
                    .toList();
            candidate.setSkills(skillEntities);

            // Extract structured info
            Map<String, Object> structured = pythonBridgeService.extractStructured(rawText);
            if (structured.containsKey("years_experience")) {
                Object exp = structured.get("years_experience");
                if (exp instanceof Integer i) candidate.setYearsExperience(i);
            }
            if (structured.containsKey("education_level")) {
                candidate.setEducationLevel((String) structured.get("education_level"));
            }

            candidateRepository.save(candidate);

            // Index in FAISS
            pythonBridgeService.indexCandidate(candidateId, rawText);

            log.info("Resume processing complete for candidate {}", candidateId);
        } catch (Exception e) {
            log.error("Async resume processing failed for candidate {}: {}", candidateId, e.getMessage());
        }
    }

    public List<Candidate> getAllCandidates() {
        return candidateRepository.findAll();
    }

    public Optional<Candidate> getById(Long id) {
        return candidateRepository.findByIdWithSkills(id);
    }

    @Transactional
    public void deleteCandidate(Long id) {
        candidateRepository.findById(id).ifPresent(c -> {
            fileStorageService.delete(c.getResumeFilePath());
            candidateRepository.delete(c);
        });
    }
}
