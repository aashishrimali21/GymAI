package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrainerDashboardStatsResponse {
    private long totalAssignedMembers;
    private long presentToday;
    private long absentToday;
    private long membersShowingProgress;
    private long membersNeedingAttention;
}
