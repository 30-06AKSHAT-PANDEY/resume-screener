package com.screener.repository;

import com.screener.model.Match;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MatchRepository extends JpaRepository<Match, Long> {

    @Query("SELECT m FROM Match m JOIN FETCH m.candidate WHERE m.job.id = :jobId ORDER BY m.totalScore DESC")
    List<Match> findByJobIdOrderByScoreDesc(Long jobId);

    List<Match> findByCandidateIdAndJobId(Long candidateId, Long jobId);

    void deleteByJobId(Long jobId);
}
