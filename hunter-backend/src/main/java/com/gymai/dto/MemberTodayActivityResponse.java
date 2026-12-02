package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MemberTodayActivityResponse {
    private Long memberId;
    private String memberName;
    private LocalDate sessionDate;
    private AttendanceResponse attendance;
    private ProgressLogResponse todayProgressLog;
    private String activeWorkoutPlanGoal;
    private List<WorkoutExerciseRequest> assignedWorkoutToday;
    private WorkoutChallengeResponse todayChallenge;
    private long totalChallengesCompleted;
    private double attendancePercentage;
    private int attendanceStreak;
    private String trainerNotes;
}
