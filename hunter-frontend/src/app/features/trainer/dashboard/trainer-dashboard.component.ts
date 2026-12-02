import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { TrainerService } from '../../../core/services/trainer.service';
import {
  MemberSummaryResponse,
  TrainerDashboardStatsResponse,
  MemberTodayActivityResponse
} from '../../../core/models/trainer.models';
import {
  WorkoutPlanResponse,
  DietPlanResponse,
  ProgressLogResponse,
  AttendanceResponse,
  WorkoutChallengeResponse
} from '../../../core/models/member.models';

@Component({
  selector: 'app-trainer-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="dashboard-wrapper">
      <div class="dashboard-container">
        
        <!-- Top Header -->
        <header class="dashboard-header awaken-card">
          <div class="user-greeting">
            <div class="avatar-circle">{{ userInitials }}</div>
            <div class="user-details">
              <h1>Trainer Command Center</h1>
              <div class="user-meta-tags">
                <span class="meta-tag">{{ currentUser()?.email }}</span>
                <span class="awaken-badge awaken-badge-purple">STAFF COACH</span>
              </div>
            </div>
          </div>
          <div class="header-actions">
            <button class="awaken-btn awaken-btn-outline" (click)="toggleProfileForm()">
              {{ showProfileForm() ? '✕ Close Profile' : '⚙ Edit Professional Bio' }}
            </button>
          </div>
        </header>

        <!-- Trainer Profile Form Card -->
        @if (showProfileForm()) {
          <div class="profile-card awaken-card">
            <h3>Trainer Professional Bio & Credentials</h3>
            <form [formGroup]="profileForm" (ngSubmit)="saveTrainerProfile()">
              <div class="form-row">
                <div class="awaken-form-group col-half">
                  <label for="specialization" class="awaken-label">Specialization / Expertise</label>
                  <input id="specialization" type="text" formControlName="specialization" class="awaken-input" placeholder="e.g. Strength & Conditioning, Hypertrophy" />
                </div>
                <div class="awaken-form-group col-half">
                  <label for="experienceYears" class="awaken-label">Experience (Years)</label>
                  <input id="experienceYears" type="number" min="0" max="50" formControlName="experienceYears" class="awaken-input" placeholder="e.g. 5" />
                </div>
              </div>
              <div class="awaken-form-group">
                <label for="bio" class="awaken-label">Professional Bio & Philosophy</label>
                <textarea id="bio" rows="3" formControlName="bio" class="awaken-textarea" placeholder="Brief background, certifications, and training approach"></textarea>
              </div>

              @if (profileSuccessMessage()) {
                <div class="awaken-alert awaken-alert-success">
                  <span>✓ {{ profileSuccessMessage() }}</span>
                </div>
              }
              @if (profileErrorMessage()) {
                <div class="awaken-alert awaken-alert-error">
                  <span>⚠️ {{ profileErrorMessage() }}</span>
                </div>
              }

              <button type="submit" class="awaken-btn awaken-btn-primary" [disabled]="isSavingProfile()">
                {{ isSavingProfile() ? 'Saving Details...' : 'Save Profile Details →' }}
              </button>
            </form>
          </div>
        }

        <!-- Global Alerts -->
        @if (errorMessage()) {
          <div class="awaken-alert awaken-alert-error">
            <span>⚠️ {{ errorMessage() }}</span>
            <button class="awaken-btn awaken-btn-danger" (click)="loadDashboardData()">Retry</button>
          </div>
        }

        <!-- Loading State -->
        @if (isLoading()) {
          <div class="loading-container">
            <div class="awaken-spinner"></div>
            <p>Loading trainer dashboard, attendance records & member rosters...</p>
          </div>
        }

        @if (!isLoading()) {
          <!-- Trainer Stats Summary Row -->
          <div class="trainer-stats-row">
            <div class="stat-card awaken-card">
              <div class="stat-icon icon-cyan">👥</div>
              <div class="stat-info">
                <span class="stat-label">Assigned Clients</span>
                <span class="stat-value">{{ stats()?.totalAssignedMembers ?? members().length }}</span>
              </div>
            </div>
            <div class="stat-card awaken-card">
              <div class="stat-icon icon-emerald">✓</div>
              <div class="stat-info">
                <span class="stat-label">Present Today</span>
                <span class="stat-value text-emerald">{{ stats()?.presentToday ?? 0 }}</span>
              </div>
            </div>
            <div class="stat-card awaken-card">
              <div class="stat-icon icon-rose">✕</div>
              <div class="stat-info">
                <span class="stat-label">Absent Today</span>
                <span class="stat-value text-rose">{{ stats()?.absentToday ?? 0 }}</span>
              </div>
            </div>
            <div class="stat-card awaken-card">
              <div class="stat-icon icon-purple">📈</div>
              <div class="stat-info">
                <span class="stat-label">Showing Progress</span>
                <span class="stat-value text-cyan">{{ stats()?.membersShowingProgress ?? 0 }}</span>
              </div>
            </div>
            <div class="stat-card awaken-card">
              <div class="stat-icon icon-amber">⚠️</div>
              <div class="stat-info">
                <span class="stat-label">Needing Attention</span>
                <span class="stat-value text-amber">{{ stats()?.membersNeedingAttention ?? 0 }}</span>
              </div>
            </div>
          </div>

          <!-- Main Section: Assigned Members Roster -->
          <section class="section-block">
            <div class="section-header">
              <div>
                <h2>Assigned Gym Members</h2>
                <p class="section-subtext">Monitor attendance, track growth trends, configure AI models, and build routines</p>
              </div>
              <span class="awaken-badge awaken-badge-cyan">{{ members().length }} members assigned</span>
            </div>

            @if (members().length === 0) {
              <div class="empty-roster-box awaken-card">
                <div class="empty-icon">👥</div>
                <h4>No Members Currently Assigned</h4>
                <p>When gym members are assigned to you by administrators, they will appear here for routine creation, progress monitoring, and attendance tracking.</p>
              </div>
            } @else {
              <div class="members-grid">
                @for (member of members(); track (member.userId || member.id || member.email)) {
                  <div class="member-card awaken-card awaken-card-interactive" [class.selected]="selectedMember()?.userId === (member.userId || member.id)">
                    <div class="member-card-header">
                      <div>
                        <h4>{{ member.fullName }}</h4>
                        <span class="member-email">{{ member.email }}</span>
                      </div>
                      <div class="badge-stack">
                        <span class="awaken-badge" [class.awaken-badge-emerald]="member.isPresentToday" [class.awaken-badge-rose]="!member.isPresentToday">
                          {{ member.isPresentToday ? '✓ Present Today' : 'Absent / Not Marked' }}
                        </span>
                      </div>
                    </div>
                    <div class="member-details">
                      <p><strong>Goal:</strong> <span class="goal-highlight">{{ member.fitnessGoal || 'Not specified' }}</span></p>
                      @if (member.dietaryPreference) {
                        <p><strong>Diet:</strong> <span class="diet-highlight">{{ member.dietaryPreference }}</span></p>
                      }
                      <p><strong>AI Engine:</strong> <span class="model-highlight">{{ formatAiModel(member.assignedAiModel) }}</span></p>
                      @if (member.phone || member.phoneNumber) {
                        <p><strong>Phone:</strong> {{ member.phone || member.phoneNumber }}</p>
                      }
                    </div>

                    <!-- Quick Attendance Mark on Card -->
                    <div class="card-quick-actions">
                      <span class="mini-label">Today's Attendance:</span>
                      <div class="btn-group-mini">
                        <button class="btn-mini btn-mini-present" [class.btn-mini-active]="member.isPresentToday" (click)="quickMarkAttendance(member, 'PRESENT')">
                          ✓ Present
                        </button>
                        <button class="btn-mini btn-mini-absent" [class.btn-mini-active]="member.isPresentToday === false" (click)="quickMarkAttendance(member, 'ABSENT')">
                          ✕ Absent
                        </button>
                      </div>
                    </div>

                    <!-- Quick Model Assignment on Card -->
                    <div class="card-model-assign">
                      <span class="mini-label">Quick Switch AI Engine:</span>
                      <div class="btn-group-mini">
                        <button class="btn-mini" [class.btn-mini-active]="member.assignedAiModel === 'RULE_BASED' || !member.assignedAiModel" (click)="assignAiModel(member, 'RULE_BASED')">Rule-Based</button>
                        <button class="btn-mini" [class.btn-mini-active]="member.assignedAiModel === 'DECISION_TREE'" (click)="assignAiModel(member, 'DECISION_TREE')">Decision Tree</button>
                        <button class="btn-mini" [class.btn-mini-active]="member.assignedAiModel === 'RANDOM_FOREST'" (click)="assignAiModel(member, 'RANDOM_FOREST')">Random Forest</button>
                      </div>
                    </div>

                    <button class="awaken-btn awaken-btn-primary btn-manage" (click)="selectMember(member)">
                      {{ selectedMember()?.userId === (member.userId || member.id) ? '✓ Managing Workspace' : 'Manage Member →' }}
                    </button>
                  </div>
                }
              </div>
            }
          </section>

          <!-- Selected Member Workspace Drawer -->
          @if (selectedMember()) {
            <section class="workspace-section awaken-card">
              <div class="workspace-header">
                <div class="workspace-title">
                  <h2>Member Workspace: <span>{{ selectedMember()?.fullName }}</span></h2>
                  <span class="awaken-badge awaken-badge-cyan">Goal: {{ selectedMember()?.fitnessGoal || 'General Fitness' }}</span>
                  <span class="awaken-badge awaken-badge-purple">Engine: {{ formatAiModel(selectedMember()?.assignedAiModel) }}</span>
                  @if (todayActivity()?.attendancePercentage != null) {
                    <span class="awaken-badge awaken-badge-emerald">Attendance: {{ todayActivity()?.attendancePercentage }}%</span>
                  }
                  @if (todayActivity()?.attendanceStreak && todayActivity()!.attendanceStreak > 0) {
                    <span class="awaken-badge awaken-badge-amber">🔥 {{ todayActivity()?.attendanceStreak }} Day Streak</span>
                  }
                </div>
                <button class="awaken-btn awaken-btn-secondary" (click)="closeWorkspace()">✕ Close Workspace</button>
              </div>

              <!-- Workspace Navigation Tabs -->
              <div class="tab-nav">
                <button class="tab-btn" [class.active]="activeTab === 'TODAY'" (click)="activeTab = 'TODAY'">
                  ⚡ Today's Activity
                </button>
                <button class="tab-btn" [class.active]="activeTab === 'PROGRESS'" (click)="activeTab = 'PROGRESS'">
                  📈 Progress & Growth
                </button>
                <button class="tab-btn" [class.active]="activeTab === 'ATTENDANCE'" (click)="activeTab = 'ATTENDANCE'">
                  📅 Attendance
                </button>
                <button class="tab-btn" [class.active]="activeTab === 'WORKOUT'" (click)="activeTab = 'WORKOUT'">
                  🏋️ Workout
                </button>
                <button class="tab-btn" [class.active]="activeTab === 'DIET'" (click)="activeTab = 'DIET'">
                  🥗 Diet
                </button>
                <button class="tab-btn" [class.active]="activeTab === 'AI_MODEL'" (click)="activeTab = 'AI_MODEL'">
                  🤖 AI Model
                </button>
              </div>

              <!-- Alerts in Workspace -->
              @if (workspaceSuccessMessage()) {
                <div class="awaken-alert awaken-alert-success">
                  <span>✓ {{ workspaceSuccessMessage() }}</span>
                </div>
              }
              @if (workspaceErrorMessage()) {
                <div class="awaken-alert awaken-alert-error">
                  <span>⚠️ {{ workspaceErrorMessage() }}</span>
                </div>
              }

              <!-- TAB 0: TODAY'S MEMBER ACTIVITY -->
              @if (activeTab === 'TODAY') {
                <div class="tab-content">
                  <div class="today-grid">
                    <!-- Card 1: Today's Attendance -->
                    <div class="today-card awaken-card">
                      <div class="today-card-header">
                        <h4>📅 Today's Attendance</h4>
                        <span class="awaken-badge" [class.awaken-badge-emerald]="todayActivity()?.attendance?.isPresent" [class.awaken-badge-rose]="!todayActivity()?.attendance?.isPresent">
                          {{ todayActivity()?.attendance?.isPresent ? 'PRESENT' : 'ABSENT / NOT MARKED' }}
                        </span>
                      </div>
                      <div class="today-card-body">
                        @if (todayActivity()?.attendance?.checkIn) {
                          <p><strong>Check-In:</strong> <span class="time-badge">{{ todayActivity()?.attendance?.checkIn }}</span></p>
                          @if (todayActivity()?.attendance?.checkOut) {
                            <p><strong>Check-Out:</strong> <span class="time-badge">{{ todayActivity()?.attendance?.checkOut }}</span></p>
                          }
                        } @else {
                          <p class="text-muted">No check-in recorded for today yet.</p>
                        }
                        <div class="btn-group-mini mt-2">
                          <button class="btn-mini btn-mini-present" (click)="quickMarkAttendance(selectedMember()!, 'PRESENT')">Mark Present</button>
                          <button class="btn-mini btn-mini-absent" (click)="quickMarkAttendance(selectedMember()!, 'ABSENT')">Mark Absent</button>
                        </div>
                      </div>
                    </div>

                    <!-- Card 2: Today's Progress Check-in -->
                    <div class="today-card awaken-card">
                      <div class="today-card-header">
                        <h4>⚖️ Today's Progress Log</h4>
                        @if (todayActivity()?.todayProgressLog) {
                          <span class="awaken-badge awaken-badge-emerald">Logged Today</span>
                        } @else {
                          <span class="awaken-badge awaken-badge-purple">Pending</span>
                        }
                      </div>
                      <div class="today-card-body">
                        @if (todayActivity()?.todayProgressLog; as log) {
                          <p><strong>Weight:</strong> <span class="metric-highlight">{{ log.weightKg }} kg</span></p>
                          @if (log.bmi) {
                            <p><strong>BMI:</strong> {{ log.bmi }}</p>
                          }
                          @if (log.bodyFatPercent) {
                            <p><strong>Body Fat:</strong> {{ log.bodyFatPercent }}%</p>
                          }
                          @if (log.notes) {
                            <p><strong>Member Notes:</strong> {{ log.notes }}</p>
                          }
                        } @else {
                          <p class="text-muted">Member has not submitted a progress check-in today.</p>
                        }
                      </div>
                    </div>

                    <!-- Card 3: Today's Assigned Workout -->
                    <div class="today-card awaken-card">
                      <div class="today-card-header">
                        <h4>🏋️ Today's Workout Split</h4>
                        <span class="awaken-badge awaken-badge-cyan">{{ todayActivity()?.activeWorkoutPlanGoal || 'Active Routine' }}</span>
                      </div>
                      <div class="today-card-body">
                        @if (todayActivity()?.assignedWorkoutToday && todayActivity()!.assignedWorkoutToday.length > 0) {
                          <ul class="mini-exercise-list">
                            @for (ex of todayActivity()!.assignedWorkoutToday; track ex.exerciseName) {
                              <li>
                                <strong>{{ ex.exerciseName }}</strong>
                                <span class="ex-meta-tag">{{ ex.sets }} sets × {{ ex.reps }} reps</span>
                              </li>
                            }
                          </ul>
                        } @else {
                          <p class="text-muted">No scheduled workout exercises for today (Rest day or no active routine).</p>
                        }
                      </div>
                    </div>

                    <!-- Card 4: Today's AWAKEN Surprise Challenge -->
                    <div class="today-card awaken-card">
                      <div class="today-card-header">
                        <h4>⚡ Today's Challenge</h4>
                        @if (todayActivity()?.todayChallenge; as ch) {
                          <span class="awaken-badge" [class.awaken-badge-emerald]="ch.status === 'COMPLETED'" [class.awaken-badge-cyan]="ch.status === 'ACCEPTED'" [class.awaken-badge-purple]="ch.status === 'PENDING'">
                            {{ ch.status }}
                          </span>
                        } @else {
                          <span class="awaken-badge awaken-badge-purple">None</span>
                        }
                      </div>
                      <div class="today-card-body">
                        @if (todayActivity()?.todayChallenge; as ch) {
                          <p class="challenge-title"><strong>{{ ch.title }}</strong></p>
                          <div class="challenge-progress-bar">
                            <div class="bar-fill" [style.width.%]="(ch.currentProgress / (ch.targetValue || 1)) * 100"></div>
                          </div>
                          <p class="challenge-stats">Progress: {{ ch.currentProgress }} / {{ ch.targetValue }} {{ ch.unit }} (+{{ ch.xpReward }} XP)</p>
                        } @else {
                          <p class="text-muted">Member has not generated or received today's AWAKEN challenge.</p>
                        }
                        <p class="completed-count">🏆 Total Challenges Mastered: <strong>{{ todayActivity()?.totalChallengesCompleted || 0 }}</strong></p>
                      </div>
                    </div>
                  </div>

                  <!-- Trainer Notes Section -->
                  <div class="notes-card awaken-card">
                    <div class="notes-header">
                      <div>
                        <h3>📝 Trainer Notes & Client Observations</h3>
                        <p class="section-subtext">Private coaching notes visible to you for personalized guidance and tracking</p>
                      </div>
                      <button class="awaken-btn awaken-btn-primary btn-sm" (click)="saveTrainerNotes()" [disabled]="isSavingNotes()">
                        {{ isSavingNotes() ? 'Saving Notes...' : 'Save Trainer Notes' }}
                      </button>
                    </div>
                    <textarea [(ngModel)]="trainerNotesInput" class="awaken-textarea notes-box" rows="4" placeholder="Enter private observations, form adjustments, dietary guidance, or motivation milestones..."></textarea>
                  </div>
                </div>
              }

              <!-- TAB 1: PROGRESS & GROWTH (CHARTS & LOGS) -->
              @if (activeTab === 'PROGRESS') {
                <div class="tab-content">
                  <!-- Metrics Growth Tiles -->
                  <div class="growth-metrics-row">
                    <div class="growth-metric-card awaken-card">
                      <span class="metric-label">Start Weight</span>
                      <span class="metric-val">{{ startWeight }} kg</span>
                    </div>
                    <div class="growth-metric-card awaken-card">
                      <span class="metric-label">Current Weight</span>
                      <span class="metric-val text-cyan">{{ currentWeight }} kg</span>
                    </div>
                    <div class="growth-metric-card awaken-card">
                      <span class="metric-label">Net Delta</span>
                      <span class="metric-val" [class.text-emerald]="weightDelta <= 0" [class.text-rose]="weightDelta > 0">
                        {{ weightDelta > 0 ? '+' + weightDelta : weightDelta }} kg
                      </span>
                    </div>
                    <div class="growth-metric-card awaken-card">
                      <span class="metric-label">Current BMI</span>
                      <span class="metric-val text-purple">{{ latestBmi }}</span>
                    </div>
                  </div>

                  <!-- Visual SVG Growth Trend Charts -->
                  @if (memberProgress().length >= 2) {
                    <div class="charts-grid">
                      <!-- Weight Trend Chart -->
                      <div class="chart-card awaken-card">
                        <div class="chart-header">
                          <h4>Weight Trend (kg)</h4>
                          <span class="awaken-badge awaken-badge-cyan">{{ memberProgress().length }} check-ins</span>
                        </div>
                        <div class="svg-container">
                          <svg viewBox="0 0 500 160" class="trend-svg">
                            <defs>
                              <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stop-color="#00f2fe" stop-opacity="0.3"/>
                                <stop offset="100%" stop-color="#00f2fe" stop-opacity="0"/>
                              </linearGradient>
                            </defs>
                            <!-- Grid lines -->
                            <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
                            <line x1="40" y1="75" x2="480" y2="75" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
                            <line x1="40" y1="130" x2="480" y2="130" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
                            <!-- Area & Line -->
                            <polygon [attr.points]="weightAreaPoints" fill="url(#weightGrad)"/>
                            <polyline [attr.points]="weightPolylinePoints" fill="none" stroke="#00f2fe" stroke-width="3" stroke-linecap="round"/>
                            <!-- Points & Labels -->
                            @for (pt of weightChartPoints; track pt.date) {
                              <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="5" fill="#00f2fe" stroke="#0f172a" stroke-width="2"/>
                              <text [attr.x]="pt.x" [attr.y]="pt.y - 8" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="bold">{{ pt.val }}</text>
                              <text [attr.x]="pt.x" y="150" text-anchor="middle" fill="#94a3b8" font-size="10">{{ pt.date | date:'MM/dd' }}</text>
                            }
                          </svg>
                        </div>
                      </div>

                      <!-- BMI Trend Chart -->
                      <div class="chart-card awaken-card">
                        <div class="chart-header">
                          <h4>BMI Trend</h4>
                          <span class="awaken-badge awaken-badge-purple">Healthy Range: 18.5 - 24.9</span>
                        </div>
                        <div class="svg-container">
                          <svg viewBox="0 0 500 160" class="trend-svg">
                            <defs>
                              <linearGradient id="bmiGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stop-color="#a855f7" stop-opacity="0.3"/>
                                <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
                              </linearGradient>
                            </defs>
                            <!-- Grid lines -->
                            <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
                            <line x1="40" y1="75" x2="480" y2="75" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
                            <line x1="40" y1="130" x2="480" y2="130" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
                            <!-- Area & Line -->
                            <polygon [attr.points]="bmiAreaPoints" fill="url(#bmiGrad)"/>
                            <polyline [attr.points]="bmiPolylinePoints" fill="none" stroke="#a855f7" stroke-width="3" stroke-linecap="round"/>
                            <!-- Points & Labels -->
                            @for (pt of bmiChartPoints; track pt.date) {
                              <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="5" fill="#a855f7" stroke="#0f172a" stroke-width="2"/>
                              <text [attr.x]="pt.x" [attr.y]="pt.y - 8" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="bold">{{ pt.val }}</text>
                              <text [attr.x]="pt.x" y="150" text-anchor="middle" fill="#94a3b8" font-size="10">{{ pt.date | date:'MM/dd' }}</text>
                            }
                          </svg>
                        </div>
                      </div>
                    </div>
                  }

                  <!-- Progress Table -->
                  <div class="history-block">
                    <h4>Member Progress Timeline</h4>
                    @if (memberProgress().length === 0) {
                      <div class="empty-table-box awaken-card">
                        <p>No progress check-ins recorded by this member yet.</p>
                      </div>
                    } @else {
                      <div class="awaken-card table-card">
                        <table class="awaken-table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Weight</th>
                              <th>Body Fat %</th>
                              <th>BMI</th>
                              <th>Member Notes</th>
                            </tr>
                          </thead>
                          <tbody>
                            @for (log of memberProgress(); track log.logDate) {
                              <tr>
                                <td>{{ log.logDate | date:'mediumDate' }}</td>
                                <td><strong>{{ log.weightKg }} kg</strong></td>
                                <td>{{ log.bodyFatPercent != null ? log.bodyFatPercent + '%' : '-' }}</td>
                                <td>{{ log.bmi != null ? log.bmi : '-' }}</td>
                                <td>{{ log.notes || '-' }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- TAB 2: ATTENDANCE RECORDING & HISTORY -->
              @if (activeTab === 'ATTENDANCE') {
                <div class="tab-content">
                  <div class="builder-card awaken-card">
                    <h3>Record / Update Gym Attendance Session</h3>
                    <form [formGroup]="attendanceForm" (ngSubmit)="submitAttendance()">
                      <div class="form-row">
                        <div class="awaken-form-group col-quarter">
                          <label for="sessionDate" class="awaken-label">Session Date *</label>
                          <input id="sessionDate" type="date" formControlName="sessionDate" class="awaken-input" />
                        </div>
                        <div class="awaken-form-group col-quarter">
                          <label for="attStatus" class="awaken-label">Status *</label>
                          <select id="attStatus" formControlName="status" class="awaken-select">
                            <option value="PRESENT">Present</option>
                            <option value="ABSENT">Absent</option>
                          </select>
                        </div>
                        <div class="awaken-form-group col-quarter">
                          <label for="checkIn" class="awaken-label">Check-In Time</label>
                          <input id="checkIn" type="time" formControlName="checkIn" class="awaken-input" />
                        </div>
                        <div class="awaken-form-group col-quarter">
                          <label for="checkOut" class="awaken-label">Check-Out Time</label>
                          <input id="checkOut" type="time" formControlName="checkOut" class="awaken-input" />
                        </div>
                      </div>

                      <button type="submit" class="awaken-btn awaken-btn-primary" [disabled]="attendanceForm.invalid || isSubmittingAttendance()">
                        {{ isSubmittingAttendance() ? 'Logging Attendance...' : 'Record Attendance Session →' }}
                      </button>
                    </form>
                  </div>

                  <!-- Existing Attendance Records -->
                  <div class="history-block">
                    <div class="sub-header">
                      <h4>Attendance History ({{ memberAttendance().length }} recorded sessions)</h4>
                      <span class="awaken-badge awaken-badge-emerald">Attendance Rate: {{ todayActivity()?.attendancePercentage || 0 }}%</span>
                    </div>
                    @if (memberAttendance().length === 0) {
                      <p class="empty-subtext">No attendance records logged for this member.</p>
                    } @else {
                      <div class="awaken-card table-card">
                        <table class="awaken-table">
                          <thead>
                            <tr>
                              <th>Session Date</th>
                              <th>Status</th>
                              <th>Check-In</th>
                              <th>Check-Out</th>
                            </tr>
                          </thead>
                          <tbody>
                            @for (att of memberAttendance(); track (att.attendanceId || att.id || att.sessionDate)) {
                              <tr>
                                <td>{{ (att.sessionDate || att.attendanceDate) | date:'mediumDate' }}</td>
                                <td>
                                  <span class="awaken-badge" [class.awaken-badge-emerald]="att.status === 'PRESENT' || att.isPresent" [class.awaken-badge-rose]="att.status === 'ABSENT' || !att.isPresent">
                                    {{ att.status || (att.isPresent ? 'PRESENT' : 'ABSENT') }}
                                  </span>
                                </td>
                                <td><span class="time-badge">{{ att.checkIn || att.checkInTime || '-' }}</span></td>
                                <td><span class="time-badge">{{ att.checkOut || att.checkOutTime || '-' }}</span></td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- TAB 3: WORKOUT PLANS -->
              @if (activeTab === 'WORKOUT') {
                <div class="tab-content">
                  <div class="builder-card awaken-card">
                    <h3>Create Custom Workout Plan</h3>
                    <form [formGroup]="workoutForm" (ngSubmit)="submitWorkoutPlan()">
                      <div class="awaken-form-group">
                        <label for="workoutGoal" class="awaken-label">Workout Plan Goal / Focus *</label>
                        <input id="workoutGoal" type="text" formControlName="goal" class="awaken-input" placeholder="e.g. 4-Day Hypertrophy Split" />
                      </div>

                      <!-- Exercises Form Array -->
                      <div formArrayName="exercises" class="exercises-container">
                        <div class="sub-header">
                          <h4>Daily Exercise Routine</h4>
                          <button type="button" class="awaken-btn awaken-btn-outline btn-sm" (click)="addExerciseRow()">+ Add Exercise</button>
                        </div>

                        @for (exGroup of workoutExercises.controls; track $index) {
                          <div [formGroupName]="$index" class="row-builder">
                            <div class="row-inputs">
                              <select formControlName="dayOfWeek" class="awaken-select day-select">
                                <option value="MON">Mon</option>
                                <option value="TUE">Tue</option>
                                <option value="WED">Wed</option>
                                <option value="THU">Thu</option>
                                <option value="FRI">Fri</option>
                                <option value="SAT">Sat</option>
                                <option value="SUN">Sun</option>
                              </select>
                              <input type="text" formControlName="exerciseName" class="awaken-input flex-2" placeholder="Exercise Name (e.g. Barbell Squats)" />
                              <input type="number" formControlName="sets" class="awaken-input w-80" placeholder="Sets" />
                              <input type="number" formControlName="reps" class="awaken-input w-80" placeholder="Reps" />
                              <input type="number" formControlName="durationMinutes" class="awaken-input w-80" placeholder="Mins" />
                              <input type="text" formControlName="notes" class="awaken-input flex-2" placeholder="Notes / Cues" />
                            </div>
                            @if (workoutExercises.length > 1) {
                              <button type="button" class="btn-remove" (click)="removeExerciseRow($index)">✕</button>
                            }
                          </div>
                        }
                      </div>

                      <button type="submit" class="awaken-btn awaken-btn-primary btn-submit-plan" [disabled]="workoutForm.invalid || isSubmittingPlan()">
                        {{ isSubmittingPlan() ? 'Saving Workout Plan...' : 'Publish Workout Plan to Member →' }}
                      </button>
                    </form>
                  </div>

                  <!-- Existing Workout Plans History -->
                  <div class="history-block">
                    <h4>Existing Workout Routines ({{ memberWorkouts().length }})</h4>
                    @if (memberWorkouts().length === 0) {
                      <p class="empty-subtext">No historical workout routines found for this member.</p>
                    } @else {
                      <div class="plans-list">
                        @for (plan of memberWorkouts(); track plan.workoutPlanId) {
                          <div class="plan-card awaken-card">
                            <div class="plan-card-header">
                              <div>
                                <h5>{{ plan.goal }}</h5>
                                <span class="plan-meta">Created by {{ plan.generatedBy }} • {{ plan.createdAt | date:'mediumDate' }}</span>
                              </div>
                              <span class="awaken-badge" [class.awaken-badge-emerald]="plan.isActive" [class.awaken-badge-rose]="!plan.isActive">
                                {{ plan.isActive ? 'Active' : 'Archived' }}
                              </span>
                            </div>
                            <ul class="exercise-list">
                              @for (ex of plan.exercises; track ex.exerciseName + ex.dayOfWeek) {
                                <li class="exercise-item">
                                  <span class="ex-day">{{ ex.dayOfWeek }}</span>
                                  <span class="ex-name">{{ ex.exerciseName }}</span>
                                  <span class="ex-meta">
                                    @if (ex.sets) { {{ ex.sets }} sets }
                                    @if (ex.reps) { × {{ ex.reps }} reps }
                                    @if (ex.durationMinutes) { ({{ ex.durationMinutes }}m) }
                                  </span>
                                </li>
                              }
                            </ul>
                          </div>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- TAB 4: DIET PLANS -->
              @if (activeTab === 'DIET') {
                <div class="tab-content">
                  <div class="builder-card awaken-card">
                    <h3>Create Custom Diet & Nutrition Plan</h3>
                    <form [formGroup]="dietForm" (ngSubmit)="submitDietPlan()">
                      <div class="form-row">
                        <div class="awaken-form-group col-third">
                          <label for="totalCalories" class="awaken-label">Daily Calories (kcal)</label>
                          <input id="totalCalories" type="number" formControlName="totalCalories" class="awaken-input" placeholder="e.g. 2400" />
                        </div>
                        <div class="awaken-form-group col-third">
                          <label for="totalProteinG" class="awaken-label">Protein Target (g)</label>
                          <input id="totalProteinG" type="number" formControlName="totalProteinG" class="awaken-input" placeholder="e.g. 150" />
                        </div>
                        <div class="awaken-form-group col-third">
                          <label for="waterIntakeMl" class="awaken-label">Water Target (ml)</label>
                          <input id="waterIntakeMl" type="number" formControlName="waterIntakeMl" class="awaken-input" placeholder="e.g. 3000" />
                        </div>
                      </div>

                      <!-- Meals Form Array -->
                      <div formArrayName="meals" class="exercises-container">
                        <div class="sub-header">
                          <h4>Meal Items Schedule</h4>
                          <button type="button" class="awaken-btn awaken-btn-outline btn-sm" (click)="addMealRow()">+ Add Meal</button>
                        </div>

                        @for (mealGroup of dietMeals.controls; track $index) {
                          <div [formGroupName]="$index" class="row-builder">
                            <div class="row-inputs">
                              <select formControlName="mealType" class="awaken-select day-select">
                                <option value="BREAKFAST">Breakfast</option>
                                <option value="LUNCH">Lunch</option>
                                <option value="SNACK">Snack</option>
                                <option value="DINNER">Dinner</option>
                              </select>
                              <input type="text" formControlName="foodItem" class="awaken-input flex-2" placeholder="Food item & portion (e.g. 3 Boiled Eggs & Toast)" />
                              <input type="number" formControlName="calories" class="awaken-input w-80" placeholder="Calories" />
                              <input type="number" formControlName="proteinG" class="awaken-input w-80" placeholder="Protein (g)" />
                              <input type="number" formControlName="carbsG" class="awaken-input w-80" placeholder="Carbs (g)" />
                              <input type="number" formControlName="fatsG" class="awaken-input w-80" placeholder="Fats (g)" />
                            </div>
                            @if (dietMeals.length > 1) {
                              <button type="button" class="btn-remove" (click)="removeMealRow($index)">✕</button>
                            }
                          </div>
                        }
                      </div>

                      <button type="submit" class="awaken-btn awaken-btn-primary btn-submit-plan" [disabled]="dietForm.invalid || isSubmittingPlan()">
                        {{ isSubmittingPlan() ? 'Saving Diet Plan...' : 'Publish Diet Plan to Member →' }}
                      </button>
                    </form>
                  </div>

                  <!-- Existing Diet Plans History -->
                  <div class="history-block">
                    <h4>Existing Diet Routines ({{ memberDiets().length }})</h4>
                    @if (memberDiets().length === 0) {
                      <p class="empty-subtext">No historical diet plans found for this member.</p>
                    } @else {
                      <div class="plans-list">
                        @for (diet of memberDiets(); track diet.dietPlanId) {
                          <div class="plan-card awaken-card">
                            <div class="plan-card-header">
                              <div>
                                <h5>Calories: {{ diet.totalCalories ? diet.totalCalories + ' kcal' : 'Custom' }}</h5>
                                <span class="plan-meta">By {{ diet.generatedBy }} • {{ diet.createdAt | date:'mediumDate' }}</span>
                              </div>
                              <span class="awaken-badge" [class.awaken-badge-emerald]="diet.isActive" [class.awaken-badge-rose]="!diet.isActive">
                                {{ diet.isActive ? 'Active' : 'Archived' }}
                              </span>
                            </div>
                            <ul class="exercise-list">
                              @for (meal of diet.meals; track meal.mealType + meal.foodItem) {
                                <li class="exercise-item">
                                  <span class="ex-day">{{ meal.mealType }}</span>
                                  <span class="ex-name">{{ meal.foodItem }}</span>
                                  <span class="ex-meta">{{ meal.calories ? meal.calories + ' kcal' : '' }}</span>
                                </li>
                              }
                            </ul>
                          </div>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- TAB 5: AI MODEL CONFIGURATION -->
              @if (activeTab === 'AI_MODEL') {
                <div class="tab-content">
                  <div class="builder-card awaken-card">
                    <div class="ai-model-header">
                      <div>
                        <h3>🤖 AI Recommendation Engine Assignment</h3>
                        <p class="section-subtext">Configure the machine learning architecture used when this member generates AI Workout & Diet routines.</p>
                      </div>
                      <span class="awaken-badge awaken-badge-purple">Active: {{ formatAiModel(selectedMember()?.assignedAiModel) }}</span>
                    </div>

                    <div class="model-cards-grid">
                      <!-- Model 1: Rule-Based -->
                      <div class="model-option-card awaken-card" [class.model-selected]="selectedMember()?.assignedAiModel === 'RULE_BASED' || !selectedMember()?.assignedAiModel">
                        <div class="model-badge-top">
                          <span class="awaken-badge awaken-badge-cyan">Expert System</span>
                        </div>
                        <h4>Rule-Based Expert Engine</h4>
                        <p class="model-desc">Deterministic physiological & biomechanical rules tailored for reliable, fast baseline fitness recommendations.</p>
                        <button class="awaken-btn awaken-btn-primary btn-select-model" [disabled]="selectedMember()?.assignedAiModel === 'RULE_BASED' || !selectedMember()?.assignedAiModel" (click)="assignAiModel(selectedMember()!, 'RULE_BASED')">
                          {{ (selectedMember()?.assignedAiModel === 'RULE_BASED' || !selectedMember()?.assignedAiModel) ? '✓ Currently Active' : 'Select Rule-Based' }}
                        </button>
                      </div>

                      <!-- Model 2: Decision Tree -->
                      <div class="model-option-card awaken-card" [class.model-selected]="selectedMember()?.assignedAiModel === 'DECISION_TREE'">
                        <div class="model-badge-top">
                          <span class="awaken-badge awaken-badge-purple">Supervised ML</span>
                        </div>
                        <h4>Decision Tree Classifier</h4>
                        <p class="model-desc">Interpretable hierarchical decision trees trained on member BMI, goals, and training age.</p>
                        <button class="awaken-btn awaken-btn-primary btn-select-model" [disabled]="selectedMember()?.assignedAiModel === 'DECISION_TREE'" (click)="assignAiModel(selectedMember()!, 'DECISION_TREE')">
                          {{ selectedMember()?.assignedAiModel === 'DECISION_TREE' ? '✓ Currently Active' : 'Select Decision Tree' }}
                        </button>
                      </div>

                      <!-- Model 3: Random Forest -->
                      <div class="model-option-card awaken-card" [class.model-selected]="selectedMember()?.assignedAiModel === 'RANDOM_FOREST'">
                        <div class="model-badge-top">
                          <span class="awaken-badge awaken-badge-emerald">Ensemble ML</span>
                        </div>
                        <h4>Random Forest Ensemble</h4>
                        <p class="model-desc">Multi-tree bagged ensemble model optimizing split volume, metabolic balance, and progressive overload.</p>
                        <button class="awaken-btn awaken-btn-primary btn-select-model" [disabled]="selectedMember()?.assignedAiModel === 'RANDOM_FOREST'" (click)="assignAiModel(selectedMember()!, 'RANDOM_FOREST')">
                          {{ selectedMember()?.assignedAiModel === 'RANDOM_FOREST' ? '✓ Currently Active' : 'Select Random Forest' }}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              }

            </section>
          }

          <!-- Assigned Members' Surprise Mission Submissions Section -->
          <section class="section-block">
            <div class="section-header">
              <div>
                <h2>⚡ Assigned Members' Surprise Mission Results</h2>
                <p class="section-subtext">Review daily physical conditioning challenge performance & completion statuses for your clients</p>
              </div>
              <span class="awaken-badge awaken-badge-cyan">{{ challengeResults().length }} mission logs</span>
            </div>

            @if (challengeResults().length === 0) {
              <div class="empty-roster-box awaken-card">
                <div class="empty-icon">⚡</div>
                <h4>No Mission Submissions Recorded Yet</h4>
                <p>When your assigned members reveal and submit results for their daily surprise workout missions, their completion data, percentages, and earned XP will appear here.</p>
              </div>
            } @else {
              <div class="awaken-card table-card">
                <table class="awaken-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Member</th>
                      <th>Mission / Exercise</th>
                      <th>Performance</th>
                      <th>Completion %</th>
                      <th>Status</th>
                      <th>XP Awarded</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (res of challengeResults(); track (res.id || (res.challengeDate + res.memberId))) {
                      <tr>
                        <td>{{ (res.submittedAt || res.challengeDate) | date:'mediumDate' }}</td>
                        <td><strong>{{ res.memberName || ('Member #' + res.memberId) }}</strong></td>
                        <td>
                          <div>
                            <strong>{{ res.title }}</strong>
                            <div class="table-sub-detail">{{ res.exerciseName }} ({{ res.difficulty }})</div>
                          </div>
                        </td>
                        <td>
                          <span class="performance-pill">
                            {{ res.completedQuantity ?? (res.status === 'COMPLETED' ? res.targetValue : 0) }} / {{ res.targetQuantity ?? res.targetValue }} {{ res.unit }}
                          </span>
                        </td>
                        <td>
                          <div class="table-progress-box">
                            <div class="table-progress-bar">
                              <div class="table-progress-fill" [style.width.%]="res.completionPercentage ?? (res.status === 'COMPLETED' ? 100 : 0)"></div>
                            </div>
                            <span class="table-pct">{{ res.completionPercentage != null ? (res.completionPercentage | number:'1.0-1') + '%' : (res.status === 'COMPLETED' ? '100%' : '0%') }}</span>
                          </div>
                        </td>
                        <td>
                          <span class="awaken-badge" [class.awaken-badge-emerald]="res.status === 'COMPLETED'" [class.awaken-badge-cyan]="res.status === 'PARTIALLY_COMPLETED'" [class.awaken-badge-rose]="res.status === 'NOT_COMPLETED'" [class.awaken-badge-purple]="res.status === 'ACCEPTED' || res.status === 'PENDING'">
                            {{ res.status === 'COMPLETED' ? 'COMPLETED' : (res.status === 'PARTIALLY_COMPLETED' ? 'PARTIALLY COMPLETED' : res.status) }}
                          </span>
                        </td>
                        <td><strong class="xp-cell-text">+{{ res.xpReward }} XP</strong></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>
        }

      </div>
    </div>
  `,
  styles: [`
    .dashboard-wrapper {
      min-height: calc(100vh - 160px);
      padding: 2rem 1.5rem 4rem;
      background: radial-gradient(circle at top left, rgba(139, 92, 246, 0.04) 0%, transparent 60%);
    }
    .dashboard-container {
      max-width: 1200px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    /* Header */
    .dashboard-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1.5rem;
      padding: 1.75rem 2rem;
    }
    .user-greeting {
      display: flex;
      align-items: center;
      gap: 1.25rem;
    }
    .avatar-circle {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--awaken-grad-purple);
      color: #ffffff;
      font-family: var(--awaken-font-display);
      font-weight: 800;
      font-size: 1.35rem;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px var(--awaken-purple-glow);
    }
    .user-details h1 {
      margin: 0 0 0.4rem 0;
      font-size: 1.6rem;
      font-family: var(--awaken-font-display);
    }
    .user-meta-tags {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      flex-wrap: wrap;
    }
    .meta-tag {
      font-size: 0.85rem;
      color: var(--awaken-text-muted);
    }

    /* Profile Card */
    .profile-card {
      border-color: rgba(139, 92, 246, 0.3);
      padding: 2rem;
    }
    .profile-card h3 {
      margin: 0 0 1.25rem 0;
      font-size: 1.2rem;
    }

    /* Section Blocks */
    .section-block {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 0.75rem;
      border-bottom: 1px solid var(--awaken-border);
      padding-bottom: 0.75rem;
    }
    .section-header h2 {
      margin: 0;
      font-size: 1.35rem;
    }
    .section-subtext {
      margin: 0.2rem 0 0 0;
      font-size: 0.825rem;
      color: var(--awaken-text-muted);
    }

    /* Trainer Stat Cards */
    .trainer-stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1.25rem;
    }
    .stat-card {
      display: flex;
      align-items: center;
      gap: 1.25rem;
      padding: 1.5rem;
    }
    .stat-icon {
      font-size: 1.75rem;
      background: var(--awaken-bg-elevated);
      width: 48px;
      height: 48px;
      border-radius: var(--awaken-radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--awaken-border);
    }
    .icon-cyan { color: var(--awaken-cyan); }
    .icon-emerald { color: #10b981; }
    .icon-rose { color: #f43f5e; }
    .icon-purple { color: #a855f7; }
    .icon-amber { color: #f59e0b; }
    .stat-info {
      display: flex;
      flex-direction: column;
    }
    .stat-label {
      font-size: 0.8rem;
      color: var(--awaken-text-muted);
      text-transform: uppercase;
      font-weight: 600;
    }
    .stat-value {
      font-size: 1.75rem;
      font-family: var(--awaken-font-display);
      font-weight: 800;
      color: #ffffff;
    }
    .text-emerald { color: #10b981 !important; }
    .text-rose { color: #f43f5e !important; }
    .text-cyan { color: #00f2fe !important; }
    .text-purple { color: #a855f7 !important; }
    .text-amber { color: #f59e0b !important; }

    /* Members Grid */
    .members-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.25rem;
    }
    .member-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1rem;
      padding: 1.5rem;
    }
    .member-card.selected {
      border-color: var(--awaken-cyan);
      box-shadow: 0 0 20px rgba(0, 242, 254, 0.2);
    }
    .member-card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.5rem;
    }
    .member-card-header h4 {
      margin: 0;
      font-size: 1.1rem;
      color: #ffffff;
    }
    .member-email {
      font-size: 0.8rem;
      color: var(--awaken-text-muted);
    }
    .member-details p {
      margin: 0.25rem 0;
      font-size: 0.875rem;
      color: var(--awaken-text-sub);
    }
    .goal-highlight {
      color: var(--awaken-cyan);
      font-weight: 600;
    }
    .diet-highlight {
      color: #10b981;
      font-weight: 600;
    }
    .model-highlight {
      color: var(--awaken-purple-glow);
      font-weight: 600;
    }

    .card-quick-actions, .card-model-assign {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      background: var(--awaken-bg-elevated);
      padding: 0.75rem;
      border-radius: var(--awaken-radius-sm);
      border: 1px solid var(--awaken-border);
    }
    .mini-label {
      font-size: 0.75rem;
      color: var(--awaken-text-muted);
      font-weight: 600;
    }
    .btn-group-mini {
      display: flex;
      gap: 0.35rem;
      flex-wrap: wrap;
    }
    .btn-mini {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--awaken-border);
      color: var(--awaken-text-sub);
      padding: 0.3rem 0.6rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      transition: var(--awaken-transition);
    }
    .btn-mini:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    .btn-mini-active {
      background: rgba(0, 242, 254, 0.15) !important;
      border-color: var(--awaken-cyan) !important;
      color: var(--awaken-cyan) !important;
    }
    .btn-mini-present.btn-mini-active {
      background: rgba(16, 185, 129, 0.15) !important;
      border-color: #10b981 !important;
      color: #10b981 !important;
    }
    .btn-mini-absent.btn-mini-active {
      background: rgba(244, 63, 94, 0.15) !important;
      border-color: #f43f5e !important;
      color: #f43f5e !important;
    }

    /* Workspace Section */
    .workspace-section {
      padding: 2rem;
      border-color: rgba(0, 242, 254, 0.3);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    }
    .workspace-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .workspace-title {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      flex-wrap: wrap;
    }
    .workspace-title h2 {
      margin: 0;
      font-size: 1.35rem;
    }
    .workspace-title span {
      color: var(--awaken-cyan);
    }

    /* Tab Navigation */
    .tab-nav {
      display: flex;
      gap: 0.5rem;
      border-bottom: 1px solid var(--awaken-border);
      padding-bottom: 0.75rem;
      margin-bottom: 1.5rem;
      overflow-x: auto;
    }
    .tab-btn {
      background: transparent;
      border: 1px solid transparent;
      padding: 0.6rem 1rem;
      color: var(--awaken-text-muted);
      font-family: var(--awaken-font-display);
      font-size: 0.9rem;
      font-weight: 600;
      border-radius: var(--awaken-radius-md);
      cursor: pointer;
      transition: var(--awaken-transition);
      white-space: nowrap;
    }
    .tab-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.04);
    }
    .tab-btn.active {
      color: var(--awaken-cyan);
      background: rgba(0, 242, 254, 0.1);
      border-color: rgba(0, 242, 254, 0.3);
    }

    /* Tab Content */
    .tab-content {
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    /* Today Grid */
    .today-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1.25rem;
    }
    .today-card {
      padding: 1.25rem;
      background: var(--awaken-bg-surface);
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .today-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      padding-bottom: 0.5rem;
    }
    .today-card-header h4 {
      margin: 0;
      font-size: 0.95rem;
    }
    .today-card-body p {
      margin: 0.35rem 0;
      font-size: 0.85rem;
      color: var(--awaken-text-sub);
    }
    .challenge-title {
      color: #ffffff;
      font-size: 0.95rem !important;
    }
    .challenge-progress-bar {
      width: 100%;
      height: 8px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      overflow: hidden;
      margin: 0.5rem 0;
    }
    .bar-fill {
      height: 100%;
      background: var(--awaken-grad-cyan);
      border-radius: 4px;
      transition: width 0.3s ease;
    }
    .challenge-stats {
      font-size: 0.8rem !important;
      color: var(--awaken-cyan) !important;
    }
    .completed-count {
      margin-top: 0.5rem !important;
      font-size: 0.8rem !important;
      color: var(--awaken-text-muted) !important;
    }
    .mini-exercise-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .mini-exercise-list li {
      display: flex;
      justify-content: space-between;
      font-size: 0.8rem;
      background: var(--awaken-bg-elevated);
      padding: 0.4rem 0.6rem;
      border-radius: 4px;
    }
    .ex-meta-tag {
      color: var(--awaken-cyan);
    }

    /* Notes Card */
    .notes-card {
      padding: 1.5rem;
      background: var(--awaken-bg-surface);
    }
    .notes-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 0.75rem;
    }
    .notes-header h3 {
      margin: 0;
      font-size: 1.1rem;
    }
    .notes-box {
      width: 100%;
      font-family: inherit;
    }

    /* Growth Metrics Row */
    .growth-metrics-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
    }
    .growth-metric-card {
      padding: 1.25rem;
      text-align: center;
      background: var(--awaken-bg-surface);
    }
    .metric-label {
      font-size: 0.75rem;
      color: var(--awaken-text-muted);
      text-transform: uppercase;
      font-weight: 600;
    }
    .metric-val {
      display: block;
      font-size: 1.5rem;
      font-family: var(--awaken-font-display);
      font-weight: 800;
      margin-top: 0.35rem;
      color: #ffffff;
    }

    /* Charts Grid */
    .charts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 1.5rem;
    }
    .chart-card {
      padding: 1.5rem;
      background: var(--awaken-bg-surface);
    }
    .chart-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .chart-header h4 {
      margin: 0;
      font-size: 1rem;
    }
    .svg-container {
      width: 100%;
      height: 160px;
    }
    .trend-svg {
      width: 100%;
      height: 100%;
    }

    /* Model Cards Grid */
    .ai-model-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .model-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.25rem;
    }
    .model-option-card {
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 0.85rem;
      background: var(--awaken-bg-surface);
      border: 1px solid var(--awaken-border);
      transition: var(--awaken-transition);
    }
    .model-selected {
      border-color: var(--awaken-cyan) !important;
      box-shadow: 0 0 20px rgba(0, 242, 254, 0.2);
    }
    .model-option-card h4 {
      margin: 0;
      font-size: 1.05rem;
      color: #ffffff;
    }
    .model-desc {
      font-size: 0.85rem;
      color: var(--awaken-text-muted);
      line-height: 1.4;
    }

    /* Form & Builder Elements */
    .builder-card {
      padding: 1.75rem;
      background: var(--awaken-bg-surface);
    }
    .builder-card h3 {
      margin: 0 0 1.25rem 0;
      font-size: 1.15rem;
    }
    .sub-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 1.25rem 0 0.75rem 0;
    }
    .sub-header h4 {
      margin: 0;
      font-size: 0.95rem;
      color: var(--awaken-text-sub);
    }
    .btn-sm {
      padding: 0.35rem 0.75rem;
      font-size: 0.8rem;
    }
    .row-builder {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.65rem;
    }
    .row-inputs {
      display: flex;
      gap: 0.5rem;
      flex: 1;
      flex-wrap: wrap;
    }
    .day-select {
      width: 100px;
    }
    .flex-2 {
      flex: 2;
      min-width: 160px;
    }
    .w-80 {
      width: 75px;
    }
    .btn-remove {
      background: rgba(244, 63, 94, 0.15);
      border: 1px solid rgba(244, 63, 94, 0.3);
      color: #fda4af;
      width: 36px;
      height: 36px;
      border-radius: var(--awaken-radius-md);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: var(--awaken-transition);
    }
    .btn-remove:hover {
      background: rgba(244, 63, 94, 0.3);
    }
    .btn-submit-plan {
      margin-top: 1.25rem;
    }

    /* History Lists */
    .history-block h4 {
      margin: 0 0 1rem 0;
      font-size: 1.1rem;
    }
    .plans-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 1rem;
    }
    .plan-card {
      padding: 1.25rem;
      background: var(--awaken-bg-surface);
    }
    .plan-card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 0.75rem;
    }
    .plan-card-header h5 {
      margin: 0;
      font-size: 1rem;
      color: #ffffff;
    }
    .plan-meta {
      font-size: 0.78rem;
      color: var(--awaken-text-muted);
    }
    .exercise-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .exercise-item {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      background: var(--awaken-bg-elevated);
      padding: 0.5rem 0.75rem;
      border-radius: var(--awaken-radius-sm);
      font-size: 0.85rem;
    }
    .ex-day {
      font-family: var(--awaken-font-display);
      font-weight: 700;
      font-size: 0.75rem;
      color: var(--awaken-cyan);
      background: rgba(0, 242, 254, 0.1);
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
    }
    .ex-name {
      flex: 1;
      color: var(--awaken-text-main);
    }
    .ex-meta {
      color: var(--awaken-text-muted);
      font-size: 0.78rem;
    }

    /* Tables */
    .table-card {
      padding: 0;
      overflow: hidden;
    }
    .awaken-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    .awaken-table th {
      background: var(--awaken-bg-surface);
      padding: 0.85rem 1.25rem;
      font-family: var(--awaken-font-display);
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--awaken-text-muted);
      text-transform: uppercase;
      border-bottom: 1px solid var(--awaken-border);
    }
    .awaken-table td {
      padding: 0.85rem 1.25rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      color: var(--awaken-text-sub);
      font-size: 0.9rem;
    }
    .time-badge {
      font-family: monospace;
      font-size: 0.85rem;
      background: var(--awaken-bg-elevated);
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      border: 1px solid var(--awaken-border);
    }

    /* Helpers */
    .form-row {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .col-half {
      flex: 1;
      min-width: 200px;
    }
    .col-third {
      flex: 1;
      min-width: 150px;
    }
    .col-quarter {
      flex: 1;
      min-width: 120px;
    }
    .empty-roster-box, .empty-table-box {
      text-align: center;
      padding: 3rem 1.5rem;
      color: var(--awaken-text-muted);
    }
    .empty-icon {
      font-size: 2.5rem;
      margin-bottom: 0.5rem;
    }
    .empty-subtext {
      color: var(--awaken-text-dim);
      font-size: 0.85rem;
      font-style: italic;
    }
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 4rem 1rem;
      color: var(--awaken-text-muted);
    }
    .table-sub-detail {
      font-size: 0.75rem;
      color: var(--awaken-text-muted);
    }
    .performance-pill {
      font-weight: 700;
      color: var(--awaken-cyan);
    }
    .table-progress-box {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }
    .table-progress-bar {
      width: 80px;
      height: 8px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 9999px;
      overflow: hidden;
    }
    .table-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #00f2fe, #10b981);
      border-radius: 9999px;
    }
    .table-pct {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--awaken-text-main);
    }
    .xp-cell-text {
      color: #facc15;
    }
    .mt-2 { margin-top: 0.5rem; }
  `]
})
export class TrainerDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private trainerService = inject(TrainerService);
  private fb = inject(FormBuilder);

  currentUser = this.authService.currentUser;

  // Signals
  members = signal<MemberSummaryResponse[]>([]);
  stats = signal<TrainerDashboardStatsResponse | null>(null);
  challengeResults = signal<WorkoutChallengeResponse[]>([]);
  selectedMember = signal<MemberSummaryResponse | null>(null);
  todayActivity = signal<MemberTodayActivityResponse | null>(null);
  memberWorkouts = signal<WorkoutPlanResponse[]>([]);
  memberDiets = signal<DietPlanResponse[]>([]);
  memberProgress = signal<ProgressLogResponse[]>([]);
  memberAttendance = signal<AttendanceResponse[]>([]);

  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  showProfileForm = signal<boolean>(false);
  isSavingProfile = signal<boolean>(false);
  profileSuccessMessage = signal<string | null>(null);
  profileErrorMessage = signal<string | null>(null);

  isSubmittingPlan = signal<boolean>(false);
  isSubmittingAttendance = signal<boolean>(false);
  isSavingNotes = signal<boolean>(false);
  workspaceSuccessMessage = signal<string | null>(null);
  workspaceErrorMessage = signal<string | null>(null);

  activeTab: 'TODAY' | 'PROGRESS' | 'ATTENDANCE' | 'WORKOUT' | 'DIET' | 'AI_MODEL' = 'TODAY';
  trainerNotesInput: string = '';

  // Forms
  profileForm: FormGroup = this.fb.group({
    specialization: [''],
    experienceYears: ['', [Validators.min(0), Validators.max(50)]],
    bio: ['']
  });

  workoutForm: FormGroup = this.fb.group({
    goal: ['', Validators.required],
    exercises: this.fb.array([])
  });

  dietForm: FormGroup = this.fb.group({
    totalCalories: ['', [Validators.min(500), Validators.max(10000)]],
    totalProteinG: ['', [Validators.min(0), Validators.max(500)]],
    waterIntakeMl: ['', [Validators.min(0), Validators.max(10000)]],
    meals: this.fb.array([])
  });

  attendanceForm: FormGroup = this.fb.group({
    sessionDate: [new Date().toISOString().split('T')[0], [Validators.required]],
    status: ['PRESENT', [Validators.required]],
    checkIn: ['07:00'],
    checkOut: ['08:30']
  });

  get userInitials(): string {
    const name = this.currentUser()?.fullName || 'Trainer';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  get workoutExercises(): FormArray {
    return this.workoutForm.get('exercises') as FormArray;
  }

  get dietMeals(): FormArray {
    return this.dietForm.get('meals') as FormArray;
  }

  // Growth computed properties
  get startWeight(): number {
    const logs = this.memberProgress();
    return logs.length > 0 ? logs[0].weightKg : (this.selectedMember()?.weightKg || 0);
  }

  get currentWeight(): number {
    const logs = this.memberProgress();
    return logs.length > 0 ? logs[logs.length - 1].weightKg : (this.selectedMember()?.weightKg || 0);
  }

  get weightDelta(): number {
    const delta = this.currentWeight - this.startWeight;
    return Math.round(delta * 10) / 10;
  }

  get latestBmi(): string {
    const logs = this.memberProgress();
    if (logs.length > 0 && logs[logs.length - 1].bmi) {
      return `${logs[logs.length - 1].bmi}`;
    }
    return '-';
  }

  // Chart computation helpers
  get weightChartPoints(): { x: number; y: number; val: number; date: string }[] {
    const logs = this.memberProgress();
    if (logs.length === 0) return [];
    const minW = Math.min(...logs.map(l => l.weightKg)) - 2;
    const maxW = Math.max(...logs.map(l => l.weightKg)) + 2;
    const range = Math.max(1, maxW - minW);

    return logs.map((l, i) => {
      const x = 50 + (i / Math.max(1, logs.length - 1)) * 400;
      const y = 130 - ((l.weightKg - minW) / range) * 100;
      return { x, y, val: l.weightKg, date: l.logDate };
    });
  }

  get weightPolylinePoints(): string {
    return this.weightChartPoints.map(p => `${p.x},${p.y}`).join(' ');
  }

  get weightAreaPoints(): string {
    const pts = this.weightChartPoints;
    if (pts.length === 0) return '';
    return `${pts[0].x},140 ${pts.map(p => `${p.x},${p.y}`).join(' ')} ${pts[pts.length - 1].x},140`;
  }

  get bmiChartPoints(): { x: number; y: number; val: number; date: string }[] {
    const logs = this.memberProgress().filter(l => l.bmi != null);
    if (logs.length === 0) return [];
    const bmis = logs.map(l => l.bmi!);
    const minB = Math.min(...bmis) - 1;
    const maxB = Math.max(...bmis) + 1;
    const range = Math.max(1, maxB - minB);

    return logs.map((l, i) => {
      const x = 50 + (i / Math.max(1, logs.length - 1)) * 400;
      const y = 130 - ((l.bmi! - minB) / range) * 100;
      return { x, y, val: l.bmi!, date: l.logDate };
    });
  }

  get bmiPolylinePoints(): string {
    return this.bmiChartPoints.map(p => `${p.x},${p.y}`).join(' ');
  }

  get bmiAreaPoints(): string {
    const pts = this.bmiChartPoints;
    if (pts.length === 0) return '';
    return `${pts[0].x},140 ${pts.map(p => `${p.x},${p.y}`).join(' ')} ${pts[pts.length - 1].x},140`;
  }

  ngOnInit(): void {
    this.loadDashboardData();
    this.initDefaultForms();
  }

  initDefaultForms(): void {
    this.addExerciseRow();
    this.addMealRow();
  }

  addExerciseRow(): void {
    const group = this.fb.group({
      dayOfWeek: ['MON', Validators.required],
      exerciseName: ['', Validators.required],
      sets: [3, [Validators.min(1)]],
      reps: [10, [Validators.min(1)]],
      durationMinutes: [''],
      notes: ['']
    });
    this.workoutExercises.push(group);
  }

  removeExerciseRow(index: number): void {
    if (this.workoutExercises.length > 1) {
      this.workoutExercises.removeAt(index);
    }
  }

  addMealRow(): void {
    const group = this.fb.group({
      mealType: ['BREAKFAST', Validators.required],
      foodItem: ['', Validators.required],
      calories: [''],
      proteinG: [''],
      carbsG: [''],
      fatsG: ['']
    });
    this.dietMeals.push(group);
  }

  removeMealRow(index: number): void {
    if (this.dietMeals.length > 1) {
      this.dietMeals.removeAt(index);
    }
  }

  loadDashboardData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.trainerService.getTrainerStats().subscribe({
      next: (s) => this.stats.set(s),
      error: () => {}
    });

    this.trainerService.getAssignedMembers().subscribe({
      next: (membersList) => {
        this.members.set(membersList || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || 'Failed to load assigned gym members.');
      }
    });

    this.trainerService.getAssignedChallengeResults().subscribe({
      next: (res) => this.challengeResults.set(res || []),
      error: (err) => console.warn('Could not load assigned challenge results', err)
    });
  }

  toggleProfileForm(): void {
    this.showProfileForm.update((v) => !v);
    this.profileSuccessMessage.set(null);
    this.profileErrorMessage.set(null);
  }

  saveTrainerProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSavingProfile.set(true);
    this.profileSuccessMessage.set(null);
    this.profileErrorMessage.set(null);

    const val = this.profileForm.value;
    this.trainerService
      .setupProfile({
        specialization: val.specialization || undefined,
        experienceYears: val.experienceYears ? Number(val.experienceYears) : undefined,
        bio: val.bio || undefined
      })
      .subscribe({
        next: (res) => {
          this.isSavingProfile.set(false);
          this.profileSuccessMessage.set(res.message || 'Trainer bio updated successfully!');
        },
        error: (err) => {
          this.isSavingProfile.set(false);
          this.profileErrorMessage.set(err.error?.message || 'Failed to save profile details.');
        }
      });
  }

  selectMember(member: MemberSummaryResponse): void {
    this.selectedMember.set(member);
    this.workspaceSuccessMessage.set(null);
    this.workspaceErrorMessage.set(null);
    this.activeTab = 'TODAY';
    this.trainerNotesInput = member.trainerNotes || '';

    const memberId = (member.userId || member.id)!;
    this.loadMemberData(memberId);
  }

  closeWorkspace(): void {
    this.selectedMember.set(null);
    this.todayActivity.set(null);
    this.memberWorkouts.set([]);
    this.memberDiets.set([]);
    this.memberProgress.set([]);
    this.memberAttendance.set([]);
  }

  loadMemberData(memberId: number): void {
    this.trainerService.getMemberTodayActivity(memberId).subscribe({
      next: (act) => {
        this.todayActivity.set(act);
        if (act.trainerNotes) {
          this.trainerNotesInput = act.trainerNotes;
        }
      },
      error: () => this.todayActivity.set(null)
    });

    this.trainerService.getWorkoutPlansForMember(memberId).subscribe({
      next: (plans: WorkoutPlanResponse[]) => this.memberWorkouts.set(plans || []),
      error: () => this.memberWorkouts.set([])
    });

    this.trainerService.getDietPlansForMember(memberId).subscribe({
      next: (diets: DietPlanResponse[]) => this.memberDiets.set(diets || []),
      error: () => this.memberDiets.set([])
    });

    this.trainerService.getMemberProgress(memberId).subscribe({
      next: (prog) => this.memberProgress.set(prog || []),
      error: () => this.memberProgress.set([])
    });

    this.trainerService.getMemberAttendance(memberId).subscribe({
      next: (att) => this.memberAttendance.set(att || []),
      error: () => this.memberAttendance.set([])
    });
  }

  quickMarkAttendance(member: MemberSummaryResponse, status: 'PRESENT' | 'ABSENT'): void {
    const memberId = (member.userId || member.id)!;
    const todayStr = new Date().toISOString().split('T')[0];

    this.trainerService.markAttendance({
      memberId,
      sessionDate: todayStr,
      status,
      checkIn: status === 'PRESENT' ? '08:00:00' : undefined
    }).subscribe({
      next: () => {
        // Update member card status
        this.members.update(list => list.map(m =>
          (m.userId || m.id) === memberId ? { ...m, isPresentToday: (status === 'PRESENT') } : m
        ));
        // Refresh stats
        this.trainerService.getTrainerStats().subscribe({
          next: s => this.stats.set(s)
        });
        // If this member is open in workspace, refresh member details
        if (this.selectedMember() && (this.selectedMember()?.userId || this.selectedMember()?.id) === memberId) {
          this.loadMemberData(memberId);
        }
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Failed to update attendance.');
      }
    });
  }

  saveTrainerNotes(): void {
    const member = this.selectedMember();
    if (!member) return;
    const memberId = (member.userId || member.id)!;

    this.isSavingNotes.set(true);
    this.workspaceSuccessMessage.set(null);
    this.workspaceErrorMessage.set(null);

    this.trainerService.updateTrainerNotes(memberId, this.trainerNotesInput).subscribe({
      next: (res) => {
        this.isSavingNotes.set(false);
        this.workspaceSuccessMessage.set(res.message || 'Trainer notes saved successfully!');
        // Update locally
        this.members.update(list => list.map(m =>
          (m.userId || m.id) === memberId ? { ...m, trainerNotes: this.trainerNotesInput } : m
        ));
      },
      error: (err) => {
        this.isSavingNotes.set(false);
        this.workspaceErrorMessage.set(err.error?.message || 'Failed to save trainer notes.');
      }
    });
  }

  submitWorkoutPlan(): void {
    const member = this.selectedMember();
    if (!member || this.workoutForm.invalid) {
      this.workoutForm.markAllAsTouched();
      return;
    }

    const memberId = (member.userId || member.id)!;
    this.isSubmittingPlan.set(true);
    this.workspaceSuccessMessage.set(null);
    this.workspaceErrorMessage.set(null);

    const val = this.workoutForm.value;
    const exercises = (val.exercises || []).map((e: any) => ({
      dayOfWeek: e.dayOfWeek,
      exerciseName: e.exerciseName,
      sets: e.sets ? Number(e.sets) : undefined,
      reps: e.reps ? Number(e.reps) : undefined,
      durationMinutes: e.durationMinutes ? Number(e.durationMinutes) : undefined,
      notes: e.notes || undefined
    }));

    this.trainerService
      .createWorkoutPlan({
        memberId,
        goal: val.goal,
        exercises
      })
      .subscribe({
        next: () => {
          this.isSubmittingPlan.set(false);
          this.workspaceSuccessMessage.set('Workout plan created and published successfully to member!');
          this.loadMemberData(memberId);
        },
        error: (err) => {
          this.isSubmittingPlan.set(false);
          this.workspaceErrorMessage.set(err.error?.message || 'Failed to publish workout plan.');
        }
      });
  }

  submitDietPlan(): void {
    const member = this.selectedMember();
    if (!member || this.dietForm.invalid) {
      this.dietForm.markAllAsTouched();
      return;
    }

    const memberId = (member.userId || member.id)!;
    this.isSubmittingPlan.set(true);
    this.workspaceSuccessMessage.set(null);
    this.workspaceErrorMessage.set(null);

    const val = this.dietForm.value;
    const meals = (val.meals || []).map((m: any) => ({
      mealType: m.mealType,
      foodItem: m.foodItem,
      calories: m.calories ? Number(m.calories) : undefined,
      proteinG: m.proteinG ? Number(m.proteinG) : undefined,
      carbsG: m.carbsG ? Number(m.carbsG) : undefined,
      fatsG: m.fatsG ? Number(m.fatsG) : undefined
    }));

    this.trainerService
      .createDietPlan({
        memberId,
        totalCalories: val.totalCalories ? Number(val.totalCalories) : undefined,
        totalProteinG: val.totalProteinG ? Number(val.totalProteinG) : undefined,
        waterIntakeMl: val.waterIntakeMl ? Number(val.waterIntakeMl) : undefined,
        meals
      })
      .subscribe({
        next: () => {
          this.isSubmittingPlan.set(false);
          this.workspaceSuccessMessage.set('Diet plan created and published successfully to member!');
          this.loadMemberData(memberId);
        },
        error: (err) => {
          this.isSubmittingPlan.set(false);
          this.workspaceErrorMessage.set(err.error?.message || 'Failed to publish diet plan.');
        }
      });
  }

  submitAttendance(): void {
    const member = this.selectedMember();
    if (!member || this.attendanceForm.invalid) {
      this.attendanceForm.markAllAsTouched();
      return;
    }

    const memberId = (member.userId || member.id)!;
    this.isSubmittingAttendance.set(true);
    this.workspaceSuccessMessage.set(null);
    this.workspaceErrorMessage.set(null);

    const val = this.attendanceForm.value;
    const isPresent = val.status === 'PRESENT';
    const checkInTime = isPresent && val.checkIn ? (val.checkIn.length === 5 ? `${val.checkIn}:00` : val.checkIn) : undefined;
    const checkOutTime = isPresent && val.checkOut ? (val.checkOut.length === 5 ? `${val.checkOut}:00` : val.checkOut) : undefined;

    this.trainerService
      .markAttendance({
        memberId,
        sessionDate: val.sessionDate,
        status: val.status,
        checkIn: checkInTime,
        checkOut: checkOutTime
      })
      .subscribe({
        next: () => {
          this.isSubmittingAttendance.set(false);
          this.workspaceSuccessMessage.set('Attendance session logged and recorded successfully!');
          this.loadMemberData(memberId);
          this.trainerService.getTrainerStats().subscribe({ next: s => this.stats.set(s) });
        },
        error: (err) => {
          this.isSubmittingAttendance.set(false);
          this.workspaceErrorMessage.set(err.error?.message || 'Failed to record attendance.');
        }
      });
  }

  formatAiModel(model: string | undefined): string {
    switch (model) {
      case 'DECISION_TREE': return 'Decision Tree';
      case 'RANDOM_FOREST': return 'Random Forest';
      default: return 'Rule-Based';
    }
  }

  assignAiModel(member: MemberSummaryResponse, algorithm: string): void {
    const memberId = (member.userId || member.id)!;
    this.trainerService.assignAiModelToMember(memberId, algorithm).subscribe({
      next: (res) => {
        // Update in members list
        this.members.update((list) =>
          list.map((m) => ((m.userId || m.id) === memberId ? { ...m, assignedAiModel: algorithm } : m))
        );
        // Update selected member if active
        if (this.selectedMember() && (this.selectedMember()?.userId || this.selectedMember()?.id) === memberId) {
          this.selectedMember.update((m) => (m ? { ...m, assignedAiModel: algorithm } : null));
        }
        this.workspaceSuccessMessage.set(res.message || `Assigned ${this.formatAiModel(algorithm)} model to member.`);
      },
      error: (err) => {
        this.workspaceErrorMessage.set(err.error?.message || 'Failed to assign AI model to member.');
      }
    });
  }
}
