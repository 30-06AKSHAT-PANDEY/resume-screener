package com.screener.controller;

import com.screener.model.Job;
import com.screener.repository.JobRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/jobs")
@RequiredArgsConstructor
@Tag(name = "Jobs", description = "Job description management")
public class JobController {

    private final JobRepository jobRepository;

    @PostMapping
    @Operation(summary = "Create a new job")
    public ResponseEntity<Job> createJob(@RequestBody Job job) {
        return ResponseEntity.status(HttpStatus.CREATED).body(jobRepository.save(job));
    }

    @GetMapping
    public ResponseEntity<List<Job>> getAllJobs() {
        return ResponseEntity.ok(jobRepository.findAll());
    }

    @GetMapping("/active")
    public ResponseEntity<List<Job>> getActiveJobs() {
        return ResponseEntity.ok(jobRepository.findByStatusOrderByCreatedAtDesc(Job.JobStatus.ACTIVE));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getJob(@PathVariable Long id) {
        return jobRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateJob(@PathVariable Long id, @RequestBody Job updated) {
        return jobRepository.findById(id).map(job -> {
            job.setTitle(updated.getTitle());
            job.setDescription(updated.getDescription());
            job.setDepartment(updated.getDepartment());
            job.setLocation(updated.getLocation());
            job.setRequiredSkillsJson(updated.getRequiredSkillsJson());
            job.setMinExperience(updated.getMinExperience());
            job.setEducationRequirement(updated.getEducationRequirement());
            job.setStatus(updated.getStatus());
            return ResponseEntity.ok(jobRepository.save(job));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteJob(@PathVariable Long id) {
        jobRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Job deleted"));
    }
}
