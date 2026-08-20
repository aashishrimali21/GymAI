package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStatsResponse {
    private long totalMembers;
    private long activeMembers;
    private long totalTrainers;
    private long activeMemberships;
    private long expiredMemberships;
    private long totalMembershipPlans;
}
