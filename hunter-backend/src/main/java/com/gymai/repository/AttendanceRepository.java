package com.gymai.repository;

import com.gymai.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByMember_UserIdOrderBySessionDateDesc(Long memberId);
    Optional<Attendance> findByMember_UserIdAndSessionDate(Long memberId, LocalDate sessionDate);
}
