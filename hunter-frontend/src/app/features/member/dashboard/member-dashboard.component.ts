import { Component, OnInit, OnDestroy, inject, signal, computed, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { MemberService } from '../../../core/services/member.service';
import {
  MemberProfileResponse,
  BmiResponse,
  BodyFatResponse,
  NutritionRequirementResponse,
  WorkoutPlanResponse,
  DietPlanResponse,
  ProgressLogResponse,
  AttendanceResponse,
  PaymentResponse,
  AiAssistantQueryResponse,
  AiChatMessage,
  WorkoutChallengeResponse
} from '../../../core/models/member.models';

@Component({
  selector: 'app-member-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ReactiveFormsModule],
  template: `
    <div class="dashboard-wrapper">
      <div class="dashboard-container">
        
        <!-- Top Welcome Header -->
        <header class="dashboard-header awaken-card">
          <div class="user-greeting">
            <div class="avatar-circle">{{ userInitials }}</div>
            <div class="user-details">
              <h1>Welcome, {{ currentUser?.fullName || 'Member' }}!</h1>
              <div class="user-meta-tags">
                <span class="meta-tag">{{ currentUser?.email }}</span>
                <span class="awaken-badge awaken-badge-cyan">ROLE: {{ currentUser?.role }}</span>
                @if (profile()?.assignedTrainerName) {
                  <span class="awaken-badge awaken-badge-emerald">Coach: {{ profile()?.assignedTrainerName }}</span>
                }
              </div>
            </div>
          </div>
          <div class="header-actions">
            <!-- AWAKEN Surprise Workout Challenge Launcher -->
            <button
              type="button"
              class="challenge-launcher-btn"
              (click)="openChallengeModal()"
              aria-label="Open AWAKEN Surprise Workout Challenge"
              [class.has-mission]="todayChallenge() && todayChallenge()?.status !== 'COMPLETED' && todayChallenge()?.status !== 'PARTIALLY_COMPLETED' && todayChallenge()?.status !== 'NOT_COMPLETED'"
              [class.is-completed]="todayChallenge()?.status === 'COMPLETED' || todayChallenge()?.status === 'PARTIALLY_COMPLETED' || todayChallenge()?.status === 'NOT_COMPLETED'"
            >
              <span class="challenge-sparkle">⚡</span>
              <span class="challenge-launcher-text">
                @if (!todayChallenge()) {
                  AWAKEN Challenge
                } @else if (todayChallenge()?.status === 'PENDING') {
                  AWAKEN Mission (+{{ todayChallenge()?.xpReward }} XP)
                } @else if (todayChallenge()?.status === 'ACCEPTED') {
                  Active: {{ todayChallenge()?.currentProgress }}/{{ todayChallenge()?.targetValue }} {{ todayChallenge()?.unit === 'SECONDS' ? 's' : '' }}
                } @else if (todayChallenge()?.status === 'COMPLETED') {
                  Mission Complete 🔥
                } @else if (todayChallenge()?.status === 'PARTIALLY_COMPLETED') {
                  Partial: {{ todayChallenge()?.completionPercentage }}% ⚡
                } @else if (todayChallenge()?.status === 'NOT_COMPLETED') {
                  Mission Closed ✕
                }
              </span>
              @if (todayChallenge()?.status === 'PENDING') {
                <span class="challenge-dot-badge">NEW</span>
              }
            </button>
            <a routerLink="/member/profile" class="awaken-btn awaken-btn-outline">
              {{ isProfileComplete() ? '⚙ Calibrate Profile' : '⚠️ Complete Profile' }}
            </a>
          </div>
        </header>

        <!-- Loading State -->
        @if (isLoading()) {
          <div class="loading-container">
            <div class="awaken-spinner"></div>
            <p>Loading biometric metrics, routines & training plans...</p>
          </div>
        }

        <!-- Global Error Alert -->
        @if (errorMessage()) {
          <div class="awaken-alert awaken-alert-error">
            <span>⚠️ {{ errorMessage() }}</span>
            <button class="awaken-btn awaken-btn-danger" (click)="loadDashboardData()">Retry</button>
          </div>
        }

        @if (!isLoading()) {
          <!-- Profile Incomplete Warning Callout -->
          @if (!isProfileComplete()) {
            <div class="incomplete-callout awaken-card">
              <div class="callout-icon">⚠️</div>
              <div class="callout-content">
                <h3>Fitness Profile Incomplete</h3>
                <p>
                  To unlock personalized BMI analytics, goal-adjusted calorie targets, body fat estimation, and AI workout & diet generators, please calibrate your biometric profile.
                </p>
                <a routerLink="/member/profile" class="awaken-btn awaken-btn-primary">Complete Profile Calibration →</a>
              </div>
            </div>
          }

          <!-- Health & Fitness Calculators Grid -->
          <section class="section-block">
            <div class="section-header">
              <div>
                <h2>Health & Fitness Metrics</h2>
                <p class="section-subtext">Biometric calculations based on your calibrated profile</p>
              </div>
              <span class="awaken-badge awaken-badge-cyan">Biometric Analytics</span>
            </div>

            <div class="calculators-grid">
              <!-- BMI Card -->
              <div class="metric-card awaken-card awaken-card-interactive">
                <div class="card-title">
                  <span class="card-icon">⚖️</span>
                  <h3>Body Mass Index (BMI)</h3>
                </div>
                @if (isProfileComplete() && bmi()) {
                  <div class="card-body">
                    <div class="metric-val">{{ bmi()?.bmi }}</div>
                    <div class="metric-badge" [ngClass]="getBmiBadgeClass(bmi()?.category)">
                      {{ bmi()?.category }}
                    </div>
                    <p class="metric-desc">Weight to height ratio</p>
                  </div>
                } @else {
                  <div class="card-empty">
                    <span>Profile required to compute BMI</span>
                  </div>
                }
              </div>

              <!-- Body Fat Card -->
              <div class="metric-card awaken-card awaken-card-interactive">
                <div class="card-title">
                  <span class="card-icon">📊</span>
                  <h3>Estimated Body Fat</h3>
                </div>
                @if (isProfileComplete() && bodyFat()) {
                  <div class="card-body">
                    <div class="metric-val">{{ bodyFat()?.bodyFatPercent }}%</div>
                    <div class="awaken-badge awaken-badge-cyan">
                      {{ bodyFat()?.category }}
                    </div>
                    <p class="metric-desc">{{ bodyFat()?.formulaUsed }}</p>
                  </div>
                } @else {
                  <div class="card-empty">
                    <span>Profile required to compute Body Fat</span>
                  </div>
                }
              </div>

              <!-- Nutrition Targets Card -->
              <div class="metric-card metric-card-wide awaken-card awaken-card-interactive">
                <div class="card-title">
                  <span class="card-icon">🥗</span>
                  <h3>Daily Nutritional Targets</h3>
                </div>
                @if (isProfileComplete() && nutrition()) {
                  <div class="nutrition-grid">
                    <div class="nutr-stat">
                      <span class="nutr-label">BMR:</span>
                      <strong class="nutr-val">{{ nutrition()?.bmr }} kcal</strong>
                    </div>
                    <div class="nutr-stat">
                      <span class="nutr-label">Target Intake:</span>
                      <strong class="nutr-val highlight">{{ nutrition()?.goalAdjustedCalories }} kcal</strong>
                    </div>
                    <div class="nutr-stat">
                      <span class="nutr-label">Protein:</span>
                      <strong class="nutr-val">{{ nutrition()?.proteinGrams }}g</strong>
                    </div>
                    <div class="nutr-stat">
                      <span class="nutr-label">Water Target:</span>
                      <strong class="nutr-val">{{ nutrition()?.waterIntakeMl }} ml</strong>
                    </div>
                  </div>
                } @else {
                  <div class="card-empty">
                    <span>Profile required to compute Caloric & Macro targets</span>
                  </div>
                }
              </div>
            </div>
          </section>

          <!-- Workout & Diet Plans Section -->
          <div class="plans-layout">
            
            <!-- Workout Plans Column -->
            <section class="plan-section">
              <div class="section-header">
                <h2>Workout Routines</h2>
                <span class="awaken-badge awaken-badge-cyan">{{ currentWorkoutPlan() ? '1 active' : '0 active' }}</span>
              </div>

              @if (!currentWorkoutPlan()) {
                <div class="empty-plan-box awaken-card">
                  <div class="empty-icon">🏋️</div>
                  <h4>No Workout Plans Assigned</h4>
                  <p>You currently do not have an active workout routine. Your coach will publish one, or you can generate an AI routine below.</p>
                </div>
              } @else {
                @if (currentWorkoutPlan(); as plan) {
                  <div class="plans-list">
                    <div class="plan-card awaken-card">
                      <div class="plan-card-header">
                        <div>
                          <h4>Goal: {{ plan.goal }}</h4>
                          <span class="plan-author">By {{ plan.generatedBy }} • {{ plan.createdAt | date:'mediumDate' }}</span>
                        </div>
                        <span class="awaken-badge" [class.awaken-badge-emerald]="plan.isActive" [class.awaken-badge-rose]="!plan.isActive">
                          {{ plan.isActive ? 'Active' : 'Archived' }}
                        </span>
                      </div>
                      <div class="plan-card-body">
                        <h5>Exercise Schedule:</h5>
                        @if (plan.exercises && plan.exercises.length > 0) {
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
                        } @else {
                          <p class="empty-subtext">No individual exercises listed.</p>
                        }
                      </div>
                    </div>
                  </div>
                }
              }
            </section>

            <!-- Diet Plans Column -->
            <section class="plan-section">
              <div class="section-header">
                <h2>Diet & Meal Plans</h2>
                <span class="awaken-badge awaken-badge-emerald">{{ currentDietPlan() ? '1 active' : '0 active' }}</span>
              </div>

              @if (!currentDietPlan()) {
                <div class="empty-plan-box awaken-card">
                  <div class="empty-icon">🍽️</div>
                  <h4>No Diet Plans Assigned</h4>
                  <p>No active nutrition plan found. Request one from your coach or generate a nutrition plan using AI Studio.</p>
                </div>
              } @else {
                @if (currentDietPlan(); as diet) {
                  <div class="plans-list">
                    <div class="plan-card awaken-card">
                      <div class="plan-card-header">
                        <div>
                          <h4>Calories: {{ diet.totalCalories ? diet.totalCalories + ' kcal' : 'Custom' }}</h4>
                          <span class="plan-author">By {{ diet.generatedBy }} • {{ diet.createdAt | date:'mediumDate' }}</span>
                        </div>
                        <span class="awaken-badge" [class.awaken-badge-emerald]="diet.isActive" [class.awaken-badge-rose]="!diet.isActive">
                          {{ diet.isActive ? 'Active' : 'Archived' }}
                        </span>
                      </div>
                      <div class="plan-card-body">
                        <h5>Meal Breakdown:</h5>
                        @if (diet.meals && diet.meals.length > 0) {
                          <ul class="meal-list">
                            @for (meal of diet.meals; track meal.mealType + meal.foodItem) {
                              <li class="meal-item">
                                <span class="meal-type">{{ meal.mealType }}</span>
                                <span class="meal-food">{{ meal.foodItem }}</span>
                                @if (meal.calories) {
                                  <span class="meal-cal">{{ meal.calories }} kcal</span>
                                }
                              </li>
                            }
                          </ul>
                        } @else {
                          <p class="empty-subtext">No meals recorded for this plan.</p>
                        }
                      </div>
                    </div>
                  </div>
                }
              }
            </section>

          </div>

          <!-- Progress Tracking Section -->
          <section class="section-block">
            <div class="section-header">
              <div>
                <h2>Progress Log & History</h2>
                <p class="section-subtext">Date-stamped weight and body composition check-ins</p>
              </div>
              <button class="awaken-btn awaken-btn-secondary" (click)="toggleProgressForm()">
                @if (showProgressForm()) {
                  <span>✕ Close Progress Log</span>
                } @else {
                  <span>+ Log Today's Progress</span>
                }
              </button>
            </div>

            <!-- Interactive Progress Form -->
            @if (showProgressForm()) {
              <div class="progress-form-card awaken-card">
                <h3>Record Health & Body Metric</h3>
                <form [formGroup]="progressForm" (ngSubmit)="submitProgressLog()">
                  <div class="form-row">
                    <div class="awaken-form-group col-half">
                      <label for="logDate" class="awaken-label">Date *</label>
                      <input id="logDate" type="date" formControlName="logDate" class="awaken-input" />
                    </div>
                    <div class="awaken-form-group col-half">
                      <label for="weightKg" class="awaken-label">Current Weight (kg) *</label>
                      <input id="weightKg" type="number" step="0.1" formControlName="weightKg" class="awaken-input" placeholder="e.g. 72.5" />
                    </div>
                  </div>
                  <div class="form-row">
                    <div class="awaken-form-group col-half">
                      <label for="bodyFatPercent" class="awaken-label">Body Fat % (Optional)</label>
                      <input id="bodyFatPercent" type="number" step="0.1" formControlName="bodyFatPercent" class="awaken-input" placeholder="e.g. 18.2" />
                    </div>
                    <div class="awaken-form-group col-half">
                      <label for="notes" class="awaken-label">Notes / Observations (Optional)</label>
                      <input id="notes" type="text" formControlName="notes" class="awaken-input" placeholder="e.g. Completed upper body workout" />
                    </div>
                  </div>

                  @if (progressSuccessMessage()) {
                    <div class="awaken-alert awaken-alert-success">
                      <span>✓ {{ progressSuccessMessage() }}</span>
                    </div>
                  }
                  @if (progressErrorMessage()) {
                    <div class="awaken-alert awaken-alert-error">
                      <span>⚠️ {{ progressErrorMessage() }}</span>
                    </div>
                  }

                  <button type="submit" class="awaken-btn awaken-btn-primary" [disabled]="progressForm.invalid || isSubmittingProgress()">
                    {{ isSubmittingProgress() ? 'Saving Entry...' : 'Save Progress Entry →' }}
                  </button>
                </form>
              </div>
            }

            <!-- Progress History Table -->
            @if (progressLogs().length === 0) {
              <div class="empty-table-box awaken-card">
                <p>No progress entries logged yet. Track your weight & measurements to monitor changes over time.</p>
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
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (log of progressLogs(); track (log.progressId || log.id || log.logDate)) {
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
          </section>

          <!-- Attendance & Payments Section -->
          <div class="plans-layout">
            <!-- Attendance History -->
            <section class="plan-section">
              <div class="section-header">
                <h2>Gym Attendance History</h2>
                <span class="awaken-badge awaken-badge-cyan">{{ attendanceLogs().length }} visits</span>
              </div>
              @if (attendanceLogs().length === 0) {
                <div class="empty-table-box awaken-card">
                  <p>No attendance records logged yet. Your check-ins will appear here once recorded at the gym.</p>
                </div>
              } @else {
                <div class="awaken-card table-card">
                  <table class="awaken-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Check-In</th>
                        <th>Check-Out</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (att of attendanceLogs(); track (att.attendanceId || att.id || att.sessionDate)) {
                        <tr>
                          <td>{{ (att.sessionDate || att.attendanceDate) | date:'mediumDate' }}</td>
                          <td><span class="time-badge">{{ att.checkIn || att.checkInTime || '-' }}</span></td>
                          <td><span class="time-badge">{{ att.checkOut || att.checkOutTime || '-' }}</span></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>

            <!-- Payment History -->
            <section class="plan-section">
              <div class="section-header">
                <h2>Membership & Payments</h2>
                <span class="awaken-badge awaken-badge-emerald">{{ paymentLogs().length }} transactions</span>
              </div>
              @if (paymentLogs().length === 0) {
                <div class="empty-table-box awaken-card">
                  <p>No payment records found on file for this account.</p>
                </div>
              } @else {
                <div class="awaken-card table-card">
                  <table class="awaken-table">
                    <thead>
                      <tr>
                        <th>Plan / Description</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (pay of paymentLogs(); track (pay.paymentId || pay.id)) {
                        <tr>
                          <td><strong>{{ pay.planName || 'Membership' }}</strong></td>
                          <td><strong class="price-text">₹{{ pay.amount }}</strong></td>
                          <td>
                            <span class="awaken-badge" [class.awaken-badge-emerald]="pay.paymentStatus === 'PAID' || pay.status === 'PAID'" [class.awaken-badge-rose]="pay.paymentStatus !== 'PAID' && pay.status !== 'PAID'">
                              {{ pay.paymentStatus || pay.status }}
                            </span>
                          </td>
                          <td>{{ (pay.paidAt || pay.paymentDate) | date:'mediumDate' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>
          </div>

          <!-- AI Recommendation Generator Block -->
          <section class="ai-section">
            <div class="section-header">
              <div>
                <h2>🤖 AI Routine Studio</h2>
                <p class="section-subtext">Intelligent personalized workout and nutrition plans engineered for your goals</p>
              </div>
              <span class="awaken-badge awaken-badge-purple">GymAI Engine</span>
            </div>

            <div class="ai-card awaken-card">
              <div class="ai-intro">
                <p>
                  Generate adaptive workout splits and personalized nutrition plans custom-tailored to your biometric profile, activity level, and dietary preferences.
                </p>
              </div>

              @if (aiSuccessMessage()) {
                <div class="awaken-alert awaken-alert-success">
                  <span>✓ {{ aiSuccessMessage() }}</span>
                </div>
              }
              @if (aiErrorMessage()) {
                <div class="awaken-alert awaken-alert-error">
                  <span>ℹ️ {{ aiErrorMessage() }}</span>
                </div>
              }

              <div class="ai-action-buttons">
                <button
                  type="button"
                  class="awaken-btn awaken-btn-primary"
                  (click)="generateAiWorkout()"
                  [disabled]="isAiGenerating() || isAiGeneratingWorkout() || !isProfileComplete()"
                >
                  @if (isAiGeneratingWorkout()) {
                    <span class="btn-spinner"></span>
                    <span>Generating Workout...</span>
                  } @else {
                    <span>⚡ Generate AI Workout Plan</span>
                  }
                </button>
                <button
                  type="button"
                  class="awaken-btn awaken-btn-secondary"
                  (click)="generateAiDiet()"
                  [disabled]="isAiGenerating() || isAiGeneratingDiet() || !isProfileComplete()"
                >
                  @if (isAiGeneratingDiet()) {
                    <span class="btn-spinner"></span>
                    <span>Generating Nutrition...</span>
                  } @else {
                    <span>🥗 Generate AI Nutrition Plan</span>
                  }
                </button>
              </div>
            </div>
          </section>

        }

        <!-- AWAKEN Surprise Workout Challenge Focus Mode Modal -->
        @if (isChallengeModalOpen()) {
          <div class="challenge-modal-backdrop" (click)="closeChallengeModal()" aria-hidden="true"></div>
          <div class="challenge-modal-container" role="dialog" aria-modal="true" aria-labelledby="challenge-modal-title">
            <div class="challenge-modal-card awaken-card">
              
              <!-- Modal Header -->
              <div class="challenge-modal-header">
                <div class="challenge-header-title-group">
                  <div class="challenge-badge-icon">⚡</div>
                  <div>
                    <div class="challenge-system-tag">AWAKEN PROTOCOL</div>
                    <h2 id="challenge-modal-title" class="challenge-title">Surprise Workout Mission</h2>
                  </div>
                </div>
                <button type="button" class="btn-close-modal" (click)="closeChallengeModal()" aria-label="Close Challenge">✕</button>
              </div>

              <!-- Modal Body -->
              <div class="challenge-modal-body">
                @if (isChallengeLoading()) {
                  <div class="challenge-loading-box">
                    <div class="awaken-spinner"></div>
                    <p>Scanning biometric readiness & generating mission...</p>
                  </div>
                } @else {
                  @if (todayChallenge(); as challenge) {

                    <!-- State 1: Surprise Reveal Unopened -->
                    @if (!isChallengeRevealed() && challenge.status === 'PENDING') {
                      <div class="mission-detection-view">
                        <div class="radar-scan-circle">
                          <span class="radar-pulse-icon">⚡</span>
                        </div>
                        <h3 class="detection-headline">DAILY MISSION DETECTED</h3>
                        <p class="detection-subtext">
                          A surprise physical conditioning challenge has been tailored to your calibrated fitness profile.
                        </p>
                        <div class="detection-xp-pill">
                          <span class="xp-star">⭐</span> Reward: +{{ challenge.xpReward }} XP
                        </div>
                        <button type="button" class="awaken-btn awaken-btn-primary btn-reveal-mission" (click)="revealChallenge()">
                          <span>⚡ REVEAL CHALLENGE</span>
                        </button>
                      </div>
                    }

                    <!-- State 2: Revealed / Pending Mission -->
                    @else if (challenge.status === 'PENDING') {
                      <div class="mission-revealed-view">
                        <div class="mission-meta-strip">
                          <span class="difficulty-chip" [class]="'diff-' + challenge.difficulty.toLowerCase()">
                            DIFFICULTY: {{ challenge.difficulty }}
                          </span>
                          <span class="category-chip">{{ challenge.category }}</span>
                          <span class="xp-badge-chip">+{{ challenge.xpReward }} XP</span>
                        </div>

                        <div class="mission-target-card">
                          <div class="target-exercise-title">{{ challenge.title }}</div>
                          <div class="target-detail">
                            Target: <strong>{{ challenge.targetValue }} {{ challenge.unit }}</strong>
                          </div>
                        </div>

                        @if (challenge.safetyTip) {
                          <div class="safety-tip-box">
                            <span class="safety-icon">🛡️</span>
                            <span class="safety-text">{{ challenge.safetyTip }}</span>
                          </div>
                        }

                        <div class="safety-disclaimer-text">
                          ⚠️ Train within your limits. Stop if you experience pain, dizziness, or unusual discomfort. Perform with strict form.
                        </div>

                        <div class="mission-actions-row">
                          <button type="button" class="awaken-btn awaken-btn-primary btn-accept-mission" (click)="acceptTodayChallenge()">
                            <span>⚡ ACCEPT CHALLENGE</span>
                          </button>
                        </div>
                      </div>
                    }

                    <!-- State 3: Active Mission / In-Progress -->
                    @else if (challenge.status === 'ACCEPTED') {
                      <div class="mission-active-view">
                        <div class="active-meta-strip">
                          <span class="active-status-badge">⚡ MISSION ACTIVE</span>
                          <span class="difficulty-chip" [class]="'diff-' + challenge.difficulty.toLowerCase()">{{ challenge.difficulty }}</span>
                          <span class="xp-badge-chip">+{{ challenge.xpReward }} XP</span>
                        </div>

                        <div class="active-exercise-display">
                          <h3 class="active-exercise-name">{{ challenge.exerciseName }}</h3>
                          <div class="progress-ratio-display">
                            <span class="current-val">{{ challenge.currentProgress }}</span>
                            <span class="divider">/</span>
                            <span class="target-val">{{ challenge.targetValue }} {{ challenge.unit }}</span>
                          </div>
                        </div>

                        <!-- Progress Bar -->
                        <div class="challenge-progress-track">
                          <div
                            class="challenge-progress-fill"
                            [style.width.%]="getProgressPercent(challenge)"
                          ></div>
                        </div>

                        <!-- Quick Progress Stepper Buttons -->
                        <div class="quick-increment-group">
                          <span class="quick-label">Quick Progress Increment:</span>
                          <div class="increment-buttons">
                            <button type="button" class="btn-inc" (click)="addChallengeProgress(1)">+1</button>
                            <button type="button" class="btn-inc" (click)="addChallengeProgress(5)">+5</button>
                            <button type="button" class="btn-inc" (click)="addChallengeProgress(10)">+10</button>
                            <button type="button" class="btn-inc btn-max" (click)="setChallengeMax()">MAX</button>
                          </div>
                        </div>

                        <!-- Actual Result Submission Input -->
                        <div class="mission-submission-box awaken-card">
                          <label class="submission-label">Submit Actual Completed (0 - {{ challenge.targetValue }} {{ challenge.unit }}):</label>
                          <div class="submission-input-row">
                            <input
                              type="number"
                              class="awaken-input submission-input"
                              min="0"
                              [max]="challenge.targetValue"
                              [(ngModel)]="customCompletedQuantity"
                              placeholder="0"
                            />
                            <button
                              type="button"
                              class="awaken-btn awaken-btn-primary btn-submit-result"
                              (click)="submitChallengeResult()"
                              [disabled]="isChallengeLoading()"
                            >
                              ⚡ SUBMIT RESULT
                            </button>
                          </div>
                          <div class="submission-preview-text">
                            @if (customCompletedQuantity >= challenge.targetValue) {
                              <span class="text-emerald">✓ 100% Target Met • Full +{{ challenge.xpReward }} XP</span>
                            } @else if (customCompletedQuantity > 0) {
                              <span class="text-cyan">⚡ {{ getPreviewPercentage(challenge) }}% Partial Completion • Proportional XP will be awarded</span>
                            } @else {
                              <span class="text-rose">✕ 0% Completed (Not Completed)</span>
                            }
                          </div>
                        </div>

                        @if (challengeActionError()) {
                          <div class="awaken-alert awaken-alert-error modal-alert">
                            <span>⚠️ {{ challengeActionError() }}</span>
                          </div>
                        }

                        <div class="action-helper-hint">
                          Record reps or seconds. You can submit full or partial completion, or claim 100% with the button above.
                        </div>
                      </div>
                    }

                    <!-- State 4: Completed, Partially Completed, or Closed Mission Result -->
                    @else if (challenge.status === 'COMPLETED' || challenge.status === 'PARTIALLY_COMPLETED' || challenge.status === 'NOT_COMPLETED') {
                      <div class="mission-completed-view">
                        <div class="victory-icon-circle" [class.icon-partial]="challenge.status === 'PARTIALLY_COMPLETED'" [class.icon-not-completed]="challenge.status === 'NOT_COMPLETED'">
                          {{ challenge.status === 'COMPLETED' ? '🔥' : (challenge.status === 'PARTIALLY_COMPLETED' ? '⚡' : '✕') }}
                        </div>
                        <h3 class="victory-headline">
                          @if (challenge.status === 'COMPLETED') {
                            MISSION COMPLETED!
                          } @else if (challenge.status === 'PARTIALLY_COMPLETED') {
                            MISSION PARTIALLY COMPLETED
                          } @else {
                            MISSION NOT COMPLETED
                          }
                        </h3>
                        <div class="victory-exercise-name">{{ challenge.title }}</div>

                        <div class="mission-result-summary-card awaken-card">
                          <div class="result-row">
                            <span class="result-label">Status:</span>
                            <span class="awaken-badge" [class.awaken-badge-emerald]="challenge.status === 'COMPLETED'" [class.awaken-badge-cyan]="challenge.status === 'PARTIALLY_COMPLETED'" [class.awaken-badge-rose]="challenge.status === 'NOT_COMPLETED'">
                              {{ challenge.status === 'COMPLETED' ? 'COMPLETED (100%)' : (challenge.status === 'PARTIALLY_COMPLETED' ? 'PARTIALLY COMPLETED' : 'NOT COMPLETED') }}
                            </span>
                          </div>
                          <div class="result-row">
                            <span class="result-label">Performance:</span>
                            <strong>
                              {{ challenge.completedQuantity ?? (challenge.status === 'COMPLETED' ? challenge.targetValue : 0) }} / {{ challenge.targetQuantity ?? challenge.targetValue }} {{ challenge.unit }}
                              @if (challenge.completionPercentage !== undefined) {
                                ({{ challenge.completionPercentage | number:'1.0-1' }}%)
                              }
                            </strong>
                          </div>
                        </div>
                        
                        <div class="victory-xp-card">
                          <div class="xp-earned-num">+{{ challenge.xpReward }} XP</div>
                          <div class="xp-earned-label">
                            {{ challenge.status === 'COMPLETED' ? 'AWARDED TO YOUR GYMAI PROFILE' : (challenge.status === 'PARTIALLY_COMPLETED' ? 'PROPORTIONAL REWARD AWARDED' : '0 XP AWARDED') }}
                          </div>
                        </div>

                        <div class="victory-stats-row">
                          <div class="stat-pill">
                            <span class="pill-label">Total Earned XP:</span>
                            <span class="pill-val">⚡ {{ challenge.totalUserXp || challenge.xpReward }} XP</span>
                          </div>
                          <div class="stat-pill">
                            <span class="pill-label">Missions Cleared:</span>
                            <span class="pill-val">🏆 {{ challenge.completedChallengesCount || 1 }}</span>
                          </div>
                        </div>

                        <p class="victory-message">
                          @if (challenge.status === 'COMPLETED') {
                            "Outstanding discipline! Your daily surprise mission for today is complete. Check back tomorrow after midnight for your next surprise challenge."
                          } @else if (challenge.status === 'PARTIALLY_COMPLETED') {
                            "Great effort! Every rep counts towards your progressive overload. Keep pushing tomorrow!"
                          } @else {
                            "Mission recorded. Reset, recover, and attack tomorrow's daily challenge with full focus."
                          }
                        </p>
                      </div>
                    }

                  }
                }
              </div>

            </div>
          </div>
        }

        <!-- AI Assistant Focus Mode Overlay / Glassmorphism Panel -->
        @if (isAssistantOpen()) {
          <div class="ai-modal-backdrop" (click)="closeAssistant()" aria-hidden="true"></div>
          <div class="ai-modal-container" role="dialog" aria-modal="true" aria-labelledby="assistant-modal-title">
            <div class="ai-modal-card awaken-card">
              
              <!-- Modal Header -->
              <div class="modal-header">
                <div class="modal-title-group">
                  <div class="modal-icon-badge">🤖</div>
                  <div>
                    <div class="modal-eyebrow">AWAKEN INTELLIGENCE</div>
                    @if (!isEditingAssistantName()) {
                      <div class="assistant-name-row">
                        <h2 id="assistant-modal-title" class="modal-title">{{ aiAssistantName() || 'Gym Buddy' }}</h2>
                        <button
                          type="button"
                          class="btn-rename-assistant"
                          (click)="startEditingAssistantName()"
                          title="Rename AI Partner"
                        >
                          ✏️ Rename
                        </button>
                      </div>
                    } @else {
                      <div class="assistant-rename-form">
                        <input
                          type="text"
                          class="awaken-input input-rename"
                          [(ngModel)]="customAssistantNameInput"
                          placeholder="e.g. Aria, FitBot"
                          maxlength="50"
                          (keyup.enter)="saveAssistantName()"
                          (keyup.escape)="cancelEditingAssistantName()"
                        />
                        <button type="button" class="awaken-btn awaken-btn-primary btn-xs" (click)="saveAssistantName()">Save</button>
                        <button type="button" class="awaken-btn awaken-btn-secondary btn-xs" (click)="cancelEditingAssistantName()">✕</button>
                      </div>
                    }
                    <p class="modal-subtitle">Your personal AI workout & nutrition partner</p>
                  </div>
                </div>
                <div class="modal-header-actions">
                  <!-- Language Selector -->
                  <div class="lang-selector-group">
                    <select
                      class="lang-select-input"
                      [(ngModel)]="selectedLanguage"
                      aria-label="Select AI Chat Language"
                      title="Select Language"
                    >
                      <option value="AUTO">🌐 Auto Detect</option>
                      <option value="EN">🇬🇧 English</option>
                      <option value="HI">🇮🇳 हिंदी (Hindi)</option>
                      <option value="GU">🇮🇳 ગુજરાતી (Gujarati)</option>
                      <option value="HINGLISH">🇮🇳 Hinglish</option>
                    </select>
                  </div>

                  @if (conversationMessages().length > 0) {
                    <button
                      type="button"
                      class="btn-clear-chat awaken-btn awaken-btn-outline"
                      (click)="clearConversation()"
                      title="Clear conversation"
                    >
                      🗑️ Clear
                    </button>
                  }
                  <button
                    type="button"
                    class="btn-close-modal"
                    (click)="closeAssistant()"
                    aria-label="Close Assistant"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <!-- Modal Body with Scrollable Conversation Thread -->
              <div class="modal-body">
                @if (conversationMessages().length === 0) {
                  <div class="modal-empty-state">
                    <div class="empty-sparkle-icon">✨</div>
                    <h3>How can I assist your fitness journey?</h3>
                    <p class="empty-sub">Ask any question about workout splits, biomechanics, diet, tall lifters, macros, home workouts, or recovery protocols in English, Hindi, Gujarati, or Hinglish.</p>
                    
                    <div class="modal-chips-container">
                      <span class="chips-label">Suggested topics:</span>
                      <div class="modal-chips-list">
                        @for (chip of suggestedQueries; track chip) {
                          <button
                            type="button"
                            class="prompt-chip"
                            (click)="selectSuggestedQuery(chip)"
                            [disabled]="isAiSearching()"
                          >
                            <span>💡 {{ chip }}</span>
                          </button>
                        }
                      </div>
                    </div>
                  </div>
                } @else {
                  <div class="conversation-thread">
                    @for (msg of conversationMessages(); track msg.id) {
                      @if (msg.sender === 'user') {
                        <div class="chat-bubble user-bubble">
                          <div class="bubble-header">
                            <span class="bubble-sender">🧑 You</span>
                            <span class="bubble-time">{{ msg.timestamp }}</span>
                          </div>
                          <div class="bubble-text">{{ msg.text }}</div>
                        </div>
                      } @else {
                        <div class="chat-bubble assistant-bubble awaken-card">
                          <div class="response-header">
                            <div class="response-meta">
                              <span class="provider-pill">⚡ {{ msg.provider || 'GymAI Intelligence Engine' }}</span>
                              @if (msg.language && msg.language !== 'EN') {
                                <span class="lang-tag">🌐 {{ msg.language }}</span>
                              }
                              @if (msg.keyTopics) {
                                @for (topic of msg.keyTopics; track topic) {
                                  <span class="topic-tag">{{ topic }}</span>
                                }
                              }
                              <span class="bubble-time">{{ msg.timestamp }}</span>
                            </div>
                            <div class="response-actions">
                              @if (speechSynthesisSupported) {
                                <button
                                  type="button"
                                  class="btn-action-small btn-audio-action"
                                  [class.active-audio]="currentlySpeakingMessageId() === msg.id"
                                  (click)="toggleSpeechOutput(msg)"
                                  [title]="currentlySpeakingMessageId() === msg.id ? 'Stop Voice Readout' : 'Listen to Answer (Voice Output)'"
                                >
                                  @if (currentlySpeakingMessageId() === msg.id) {
                                    <span>⏹️ Stop</span>
                                  } @else {
                                    <span>🔊 Listen</span>
                                  }
                                </button>
                              }
                              <button class="btn-action-small" (click)="copyMessageText(msg.text)" title="Copy answer">
                                📋 Copy
                              </button>
                            </div>
                          </div>

                          <!-- Text Content -->
                          <div class="response-content" [innerHTML]="formatAiResponse(msg.text)"></div>

                          <!-- Visual Exercise Diagram Card -->
                          @if (msg.imageUrl) {
                            <div class="exercise-diagram-card awaken-card">
                              <div class="diagram-header">
                                <span class="diagram-badge">📸 Biomechanics Guide</span>
                                <span class="diagram-title">{{ msg.imageTitle || 'Exercise Biomechanics Diagram' }}</span>
                              </div>
                              <div class="diagram-img-wrapper">
                                <img [src]="msg.imageUrl" [alt]="msg.imageTitle || 'Exercise Form Diagram'" class="exercise-svg-img" loading="lazy" />
                              </div>
                              <div class="diagram-footer">
                                <span>📐 Vector Form & Alignment Demonstration</span>
                              </div>
                            </div>
                          }
                        </div>
                      }
                    }
                  </div>
                }
              </div>

              <!-- Error Alert in Modal -->
              @if (aiAssistantError()) {
                <div class="modal-alert awaken-alert awaken-alert-error">
                  <span>⚠️ {{ aiAssistantError() }}</span>
                </div>
              }

              <!-- Input Footer -->
              <div class="modal-footer">
                @if (isListening()) {
                  <div class="voice-listening-banner">
                    <span class="listening-wave-dot"></span>
                    <span>Listening... Speak your question in {{ getLanguageLabel() }}</span>
                  </div>
                }
                <div class="ai-search-capsule modal-input-capsule" [class.focused]="isSearchFocused" [class.loading]="isAiSearching()" [class.listening]="isListening()">
                  <span class="capsule-icon">⚡</span>
                  <input
                    type="text"
                    class="ai-search-input"
                    [placeholder]="isListening() ? 'Listening to your voice...' : 'Ask GymAI anything about fitness...'"
                    [(ngModel)]="aiSearchQuery"
                    (keyup.enter)="askAiAssistant()"
                    (focus)="isSearchFocused = true"
                    (blur)="isSearchFocused = false"
                    [disabled]="isAiSearching()"
                  />
                  
                  @if (speechRecognitionSupported) {
                    <button
                      type="button"
                      class="btn-mic"
                      [class.listening]="isListening()"
                      (click)="toggleSpeechRecognition()"
                      [title]="isListening() ? 'Stop listening' : 'Speak your question (Voice Input)'"
                      [attr.aria-label]="isListening() ? 'Stop voice recording' : 'Start voice input'"
                    >
                      <span class="mic-icon">🎙️</span>
                    </button>
                  }

                  @if (aiSearchQuery) {
                    <button type="button" class="btn-clear-input" (click)="aiSearchQuery = ''" title="Clear input">✕</button>
                  }
                  <button
                    type="button"
                    class="awaken-btn awaken-btn-primary ai-search-btn"
                    (click)="askAiAssistant()"
                    [disabled]="isAiSearching() || !aiSearchQuery.trim()"
                    aria-label="Send prompt"
                  >
                    @if (isAiSearching()) {
                      <span class="btn-spinner"></span>
                    } @else {
                      <span>➤</span>
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- Floating 🤖 AI Gym Buddy Launcher with Temporary Speech Bubble -->
        <aside class="floating-gym-buddy-container" aria-label="AI Gym Buddy">
          @if (gymBuddySpeechText() && !isAssistantOpen()) {
            <div class="gym-buddy-speech-bubble" (click)="openAssistant()" role="tooltip">
              <span class="speech-text">{{ gymBuddySpeechText() }}</span>
              <span class="speech-arrow"></span>
            </div>
          }
          <button
            type="button"
            class="floating-robot-btn"
            (click)="toggleAssistant()"
            [attr.aria-label]="(aiAssistantName() || 'Gym Buddy') + ' - AI Fitness Partner'"
            [class.active]="isAssistantOpen()"
          >
            <span class="robot-avatar">🤖</span>
            <span class="robot-glow"></span>
          </button>
        </aside>

      </div>
    </div>
  `,
  styles: [`
    .dashboard-wrapper {
      min-height: calc(100vh - 160px);
      padding: 2rem 1.5rem 4rem;
      background: radial-gradient(circle at top right, rgba(0, 242, 254, 0.04) 0%, transparent 60%);
    }
    .dashboard-container {
      max-width: 1200px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    /* Dashboard Header */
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
      background: var(--awaken-grad-cyan);
      color: #04101e;
      font-family: var(--awaken-font-display);
      font-weight: 800;
      font-size: 1.35rem;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px var(--awaken-cyan-glow);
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

    /* Incomplete Callout */
    .incomplete-callout {
      display: flex;
      align-items: flex-start;
      gap: 1.25rem;
      border-color: rgba(245, 158, 11, 0.3);
      background: rgba(245, 158, 11, 0.06);
      padding: 1.75rem;
    }
    .callout-icon {
      font-size: 2rem;
    }
    .callout-content h3 {
      margin: 0 0 0.4rem 0;
      color: #fcd34d;
      font-size: 1.2rem;
    }
    .callout-content p {
      margin: 0 0 1rem 0;
      color: var(--awaken-text-sub);
      font-size: 0.9rem;
      line-height: 1.5;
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

    /* Calculators Grid */
    .calculators-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1.25rem;
    }
    .metric-card-wide {
      grid-column: span 2;
    }
    @media (max-width: 900px) {
      .metric-card-wide {
        grid-column: span 1;
      }
    }
    .card-title {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      margin-bottom: 1rem;
    }
    .card-title h3 {
      margin: 0;
      font-size: 1.05rem;
      color: var(--awaken-text-main);
    }
    .card-icon {
      font-size: 1.25rem;
    }
    .metric-val {
      font-family: var(--awaken-font-display);
      font-size: 2.25rem;
      font-weight: 800;
      color: var(--awaken-cyan);
      letter-spacing: -0.02em;
    }
    .metric-badge {
      display: inline-block;
      padding: 0.25rem 0.65rem;
      font-size: 0.75rem;
      font-weight: 700;
      border-radius: var(--awaken-radius-full);
      margin-top: 0.4rem;
      text-transform: uppercase;
    }
    .badge-normal {
      background: rgba(16, 185, 129, 0.15);
      color: var(--awaken-emerald);
      border: 1px solid rgba(16, 185, 129, 0.3);
    }
    .badge-warn {
      background: rgba(245, 158, 11, 0.15);
      color: var(--awaken-amber);
      border: 1px solid rgba(245, 158, 11, 0.3);
    }
    .badge-danger {
      background: rgba(244, 63, 94, 0.15);
      color: var(--awaken-rose);
      border: 1px solid rgba(244, 63, 94, 0.3);
    }
    .badge-neutral {
      background: rgba(0, 242, 254, 0.15);
      color: var(--awaken-cyan);
      border: 1px solid rgba(0, 242, 254, 0.3);
    }
    .metric-desc {
      margin: 0.5rem 0 0 0;
      font-size: 0.8rem;
      color: var(--awaken-text-muted);
    }
    .card-empty {
      padding: 1.5rem 0;
      color: var(--awaken-text-dim);
      font-size: 0.85rem;
      font-style: italic;
    }

    /* Nutrition Grid */
    .nutrition-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }
    .nutr-stat {
      background: var(--awaken-bg-surface);
      padding: 0.85rem 1rem;
      border-radius: var(--awaken-radius-md);
      border: 1px solid var(--awaken-border);
      display: flex;
      flex-direction: column;
    }
    .nutr-label {
      font-size: 0.75rem;
      color: var(--awaken-text-muted);
      text-transform: uppercase;
      font-weight: 600;
    }
    .nutr-val {
      font-size: 1.25rem;
      color: #ffffff;
      font-family: var(--awaken-font-display);
      font-weight: 700;
    }
    .nutr-val.highlight {
      color: var(--awaken-cyan);
    }

    /* Plans Layout */
    .plans-layout {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
      gap: 1.5rem;
    }
    @media (max-width: 600px) {
      .plans-layout {
        grid-template-columns: 1fr;
      }
    }
    .plans-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .plan-card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1rem;
    }
    .plan-card-header h4 {
      margin: 0;
      font-size: 1.1rem;
      color: #ffffff;
    }
    .plan-author {
      font-size: 0.8rem;
      color: var(--awaken-text-muted);
    }
    .plan-card-body h5 {
      margin: 0 0 0.65rem 0;
      font-size: 0.9rem;
      color: var(--awaken-text-sub);
    }
    .exercise-list, .meal-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .exercise-item, .meal-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: var(--awaken-bg-surface);
      padding: 0.6rem 0.85rem;
      border-radius: var(--awaken-radius-sm);
      border: 1px solid var(--awaken-border);
      font-size: 0.875rem;
    }
    .ex-day, .meal-type {
      font-family: var(--awaken-font-display);
      font-weight: 700;
      font-size: 0.75rem;
      color: var(--awaken-cyan);
      background: rgba(0, 242, 254, 0.1);
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
    }
    .ex-name, .meal-food {
      flex: 1;
      color: var(--awaken-text-main);
    }
    .ex-meta, .meal-cal {
      color: var(--awaken-text-muted);
      font-size: 0.8rem;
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
    .awaken-table tr:hover td {
      background: rgba(255, 255, 255, 0.02);
    }
    .time-badge {
      font-family: monospace;
      font-size: 0.85rem;
      background: var(--awaken-bg-surface);
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      border: 1px solid var(--awaken-border);
    }
    .price-text {
      color: var(--awaken-emerald);
      font-size: 1rem;
    }

    /* Gemini-Style AI Assistant / Search Bar */
    .ai-assistant-section {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .ai-assistant-card {
      position: relative;
      background: linear-gradient(135deg, rgba(13, 27, 42, 0.95) 0%, rgba(20, 18, 40, 0.92) 100%);
      border: 1px solid rgba(0, 242, 254, 0.25);
      box-shadow: 0 8px 32px rgba(0, 242, 254, 0.08), 0 0 20px rgba(139, 92, 246, 0.06);
      padding: 2rem;
      border-radius: var(--awaken-radius-lg, 16px);
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      overflow: hidden;
    }
    .assistant-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
    }
    .assistant-title-group {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
    }
    .sparkle-icon {
      font-size: 1.75rem;
      background: rgba(0, 242, 254, 0.12);
      border: 1px solid rgba(0, 242, 254, 0.3);
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 16px rgba(0, 242, 254, 0.2);
    }
    .assistant-badge {
      display: inline-block;
      margin-bottom: 0.35rem;
      font-size: 0.7rem;
      letter-spacing: 0.05em;
    }
    .assistant-heading {
      margin: 0 0 0.25rem 0;
      font-size: 1.35rem;
      font-family: var(--awaken-font-display);
      background: linear-gradient(90deg, #ffffff 0%, #00f2fe 70%, #8b5cf6 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .assistant-sub {
      margin: 0;
      font-size: 0.85rem;
      color: var(--awaken-text-muted);
    }

    /* Search Bar Capsule */
    .ai-search-capsule {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: rgba(4, 16, 30, 0.85);
      border: 1.5px solid rgba(0, 242, 254, 0.3);
      border-radius: 9999px;
      padding: 0.5rem 0.6rem 0.5rem 1.25rem;
      transition: all 0.25s ease;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.05);
    }
    .ai-search-capsule.focused {
      border-color: var(--awaken-cyan);
      box-shadow: 0 0 24px rgba(0, 242, 254, 0.35), 0 4px 20px rgba(0, 0, 0, 0.5);
    }
    .ai-search-capsule.loading {
      border-color: rgba(139, 92, 246, 0.6);
      box-shadow: 0 0 20px rgba(139, 92, 246, 0.3);
    }
    .capsule-icon {
      font-size: 1.2rem;
      color: var(--awaken-cyan);
    }
    .ai-search-input {
      flex: 1;
      background: transparent;
      border: none;
      outline: none;
      color: #ffffff;
      font-size: 0.95rem;
      font-family: inherit;
    }
    .ai-search-input::placeholder {
      color: var(--awaken-text-dim, #64748b);
    }
    .btn-clear-input {
      background: transparent;
      border: none;
      color: var(--awaken-text-muted);
      cursor: pointer;
      font-size: 0.9rem;
      padding: 0.25rem 0.5rem;
      border-radius: 50%;
    }
    .btn-clear-input:hover {
      color: #ffffff;
    }
    .ai-search-btn {
      padding: 0.6rem 1.35rem;
      border-radius: 9999px;
      font-weight: 700;
      font-size: 0.875rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      box-shadow: 0 2px 12px var(--awaken-cyan-glow);
    }
    .btn-spinner {
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* AWAKEN Surprise Challenge Launcher Button */
    .challenge-launcher-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      background: linear-gradient(135deg, rgba(234, 179, 8, 0.12), rgba(249, 115, 22, 0.12));
      border: 1.5px solid rgba(234, 179, 8, 0.4);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      color: #ffffff;
      padding: 0.55rem 1.2rem;
      border-radius: 9999px;
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3), 0 0 12px rgba(234, 179, 8, 0.15);
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .challenge-launcher-btn:hover {
      background: linear-gradient(135deg, rgba(234, 179, 8, 0.22), rgba(249, 115, 22, 0.22));
      border-color: #facc15;
      transform: translateY(-2px) scale(1.02);
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45), 0 0 18px rgba(234, 179, 8, 0.35);
      color: #ffffff;
    }
    .challenge-launcher-btn.is-completed {
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(6, 182, 212, 0.12));
      border-color: rgba(16, 185, 129, 0.4);
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3), 0 0 12px rgba(16, 185, 129, 0.15);
    }
    .challenge-launcher-btn.is-completed:hover {
      border-color: #10b981;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45), 0 0 18px rgba(16, 185, 129, 0.35);
    }
    .challenge-sparkle {
      font-size: 1.1rem;
      color: #facc15;
      animation: pulseSparkle 2s infinite ease-in-out;
    }
    .challenge-dot-badge {
      background: #facc15;
      color: #0f172a;
      font-size: 0.65rem;
      font-weight: 800;
      padding: 0.12rem 0.45rem;
      border-radius: 9999px;
      letter-spacing: 0.03em;
      box-shadow: 0 0 8px rgba(250, 204, 21, 0.6);
    }

    /* Challenge Focus Mode Modal Backdrop & Container */
    .challenge-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 8, 20, 0.75);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      z-index: 1000;
      animation: backdropFadeIn 0.25s ease;
    }
    .challenge-modal-container {
      position: fixed;
      inset: 0;
      z-index: 1001;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.25rem;
      animation: containerFadeIn 0.25s ease;
    }
    .challenge-modal-card {
      width: 100%;
      max-width: 500px;
      max-height: 88vh;
      background: rgba(6, 16, 32, 0.96);
      border: 1.5px solid rgba(234, 179, 8, 0.35);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85), 0 0 32px rgba(234, 179, 8, 0.15);
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      animation: modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .challenge-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.2rem 1.4rem;
      border-bottom: 1px solid rgba(234, 179, 8, 0.15);
      background: rgba(234, 179, 8, 0.03);
    }
    .challenge-header-title-group {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .challenge-badge-icon {
      font-size: 1.3rem;
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: rgba(234, 179, 8, 0.15);
      border: 1px solid rgba(234, 179, 8, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 14px rgba(234, 179, 8, 0.3);
    }
    .challenge-system-tag {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #facc15;
      text-transform: uppercase;
    }
    .challenge-title {
      font-size: 1.05rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0;
    }
    .challenge-modal-body {
      padding: 1.5rem 1.4rem;
      overflow-y: auto;
      max-height: calc(88vh - 80px);
    }

    /* State 1: Mission Detection & Reveal */
    .mission-detection-view {
      text-align: center;
      padding: 1rem 0;
    }
    .radar-scan-circle {
      width: 84px;
      height: 84px;
      border-radius: 50%;
      border: 2px dashed rgba(234, 179, 8, 0.6);
      background: radial-gradient(circle, rgba(234, 179, 8, 0.2), transparent 70%);
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1.25rem;
      box-shadow: 0 0 24px rgba(234, 179, 8, 0.25);
    }
    .radar-pulse-icon {
      font-size: 2.2rem;
      color: #facc15;
      animation: pulseSparkle 1.5s infinite ease-in-out;
    }
    .detection-headline {
      font-size: 1.25rem;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #ffffff;
      margin: 0 0 0.5rem;
    }
    .detection-subtext {
      color: var(--awaken-text-muted);
      font-size: 0.875rem;
      line-height: 1.5;
      max-width: 360px;
      margin: 0 auto 1.25rem;
    }
    .detection-xp-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      background: rgba(234, 179, 8, 0.12);
      border: 1px solid rgba(234, 179, 8, 0.35);
      color: #fde047;
      padding: 0.4rem 1rem;
      border-radius: 9999px;
      font-weight: 700;
      font-size: 0.875rem;
      margin-bottom: 1.5rem;
    }
    .btn-reveal-mission {
      width: 100%;
      padding: 0.85rem;
      font-size: 0.95rem;
      font-weight: 700;
      letter-spacing: 0.04em;
    }

    /* State 2: Revealed / Pending Details */
    .mission-revealed-view {
      display: flex;
      flex-direction: column;
      gap: 1.15rem;
    }
    .mission-meta-strip, .active-meta-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }
    .difficulty-chip {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.2rem 0.6rem;
      border-radius: 9999px;
      text-transform: uppercase;
    }
    .diff-easy {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
    }
    .diff-normal {
      background: rgba(0, 242, 254, 0.15);
      border: 1px solid rgba(0, 242, 254, 0.4);
      color: #38bdf8;
    }
    .diff-hard {
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.4);
      color: #f87171;
    }
    .category-chip {
      font-size: 0.72rem;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--awaken-border);
      color: var(--awaken-text-sub);
      padding: 0.2rem 0.55rem;
      border-radius: 9999px;
    }
    .xp-badge-chip {
      font-size: 0.72rem;
      font-weight: 700;
      background: rgba(234, 179, 8, 0.15);
      border: 1px solid rgba(234, 179, 8, 0.4);
      color: #facc15;
      padding: 0.2rem 0.6rem;
      border-radius: 9999px;
      margin-left: auto;
    }
    .mission-target-card {
      background: rgba(4, 14, 28, 0.85);
      border: 1.5px solid rgba(234, 179, 8, 0.3);
      padding: 1.5rem;
      border-radius: 16px;
      text-align: center;
      box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.5);
    }
    .target-exercise-title {
      font-size: 1.4rem;
      font-weight: 800;
      color: #ffffff;
      margin-bottom: 0.4rem;
      letter-spacing: 0.02em;
    }
    .target-detail {
      font-size: 0.95rem;
      color: var(--awaken-text-sub);
    }
    .target-detail strong {
      color: #facc15;
      font-size: 1.1rem;
    }
    .safety-tip-box {
      display: flex;
      align-items: flex-start;
      gap: 0.6rem;
      background: rgba(139, 92, 246, 0.1);
      border: 1px solid rgba(139, 92, 246, 0.3);
      padding: 0.85rem 1rem;
      border-radius: 12px;
      font-size: 0.825rem;
      color: #e2e8f0;
      line-height: 1.45;
    }
    .safety-disclaimer-text {
      font-size: 0.75rem;
      color: var(--awaken-text-dim, #64748b);
      text-align: center;
      line-height: 1.4;
      padding: 0 0.5rem;
    }
    .btn-accept-mission {
      width: 100%;
      padding: 0.85rem;
      font-size: 0.95rem;
      font-weight: 700;
      letter-spacing: 0.04em;
    }

    /* State 3: Active Mission & Progress */
    .mission-active-view {
      display: flex;
      flex-direction: column;
      gap: 1.15rem;
    }
    .active-status-badge {
      font-size: 0.72rem;
      font-weight: 800;
      background: rgba(234, 179, 8, 0.2);
      border: 1px solid rgba(234, 179, 8, 0.5);
      color: #fde047;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
      letter-spacing: 0.05em;
    }
    .active-exercise-display {
      text-align: center;
      padding: 0.5rem 0;
    }
    .active-exercise-name {
      font-size: 1.35rem;
      font-weight: 800;
      color: #ffffff;
      margin: 0 0 0.4rem;
    }
    .progress-ratio-display {
      font-size: 1.6rem;
      font-weight: 800;
    }
    .progress-ratio-display .current-val {
      color: #facc15;
    }
    .progress-ratio-display .divider {
      color: var(--awaken-text-dim, #64748b);
      margin: 0 0.25rem;
    }
    .progress-ratio-display .target-val {
      color: #94a3b8;
      font-size: 1.1rem;
    }
    .challenge-progress-track {
      width: 100%;
      height: 14px;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 9999px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .challenge-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #facc15, #f97316);
      border-radius: 9999px;
      transition: width 0.35s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 0 12px rgba(250, 204, 21, 0.5);
    }
    .quick-increment-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .quick-label {
      font-size: 0.78rem;
      color: var(--awaken-text-muted);
      text-transform: uppercase;
      font-weight: 600;
      letter-spacing: 0.03em;
    }
    .increment-buttons {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.5rem;
    }
    .btn-inc {
      background: rgba(255, 255, 255, 0.06);
      border: 1.5px solid rgba(234, 179, 8, 0.3);
      color: #facc15;
      padding: 0.6rem 0.5rem;
      border-radius: 12px;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
      font-family: inherit;
    }
    .btn-inc:hover {
      background: rgba(234, 179, 8, 0.2);
      border-color: #facc15;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(234, 179, 8, 0.25);
    }
    .btn-inc.btn-max {
      border-color: rgba(0, 242, 254, 0.4);
      color: var(--awaken-cyan);
    }
    .btn-inc.btn-max:hover {
      background: rgba(0, 242, 254, 0.2);
      border-color: var(--awaken-cyan);
      box-shadow: 0 4px 12px rgba(0, 242, 254, 0.25);
    }
    .target-reached-banner {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
      padding: 0.65rem 1rem;
      border-radius: 12px;
      font-size: 0.85rem;
      font-weight: 600;
      text-align: center;
    }
    .btn-complete-mission {
      width: 100%;
      padding: 0.85rem;
      font-size: 0.95rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      background: linear-gradient(135deg, #facc15, #f97316);
      color: #0f172a;
      border: none;
      box-shadow: 0 4px 20px rgba(249, 115, 22, 0.4);
    }
    .action-helper-hint {
      font-size: 0.78rem;
      color: var(--awaken-text-dim, #64748b);
      text-align: center;
      line-height: 1.4;
    }

    /* Actual Result Submission Box */
    .mission-submission-box {
      background: rgba(4, 14, 28, 0.85);
      border: 1.5px solid rgba(0, 242, 254, 0.35);
      border-radius: 14px;
      padding: 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .submission-label {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--awaken-text-sub);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .submission-input-row {
      display: flex;
      gap: 0.75rem;
      align-items: center;
    }
    .submission-input {
      flex: 1;
      font-size: 1.1rem;
      font-weight: 800;
      text-align: center;
      color: var(--awaken-cyan);
      border-color: rgba(0, 242, 254, 0.4);
      background: rgba(0, 0, 0, 0.4);
    }
    .btn-submit-result {
      padding: 0.65rem 1.25rem;
      font-weight: 800;
      white-space: nowrap;
    }
    .submission-preview-text {
      font-size: 0.78rem;
      font-weight: 600;
    }

    /* State 4: Completed Mission */
    .mission-completed-view {
      text-align: center;
      padding: 0.5rem 0;
    }
    .victory-icon-circle {
      font-size: 2.5rem;
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(234, 179, 8, 0.25), transparent 70%);
      border: 2px solid #facc15;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 0.75rem;
      box-shadow: 0 0 24px rgba(250, 204, 21, 0.4);
      animation: pulseSparkle 2s infinite ease-in-out;
    }
    .victory-icon-circle.icon-partial {
      background: radial-gradient(circle, rgba(0, 242, 254, 0.25), transparent 70%);
      border-color: var(--awaken-cyan);
      box-shadow: 0 0 24px var(--awaken-cyan-glow);
    }
    .victory-icon-circle.icon-not-completed {
      background: radial-gradient(circle, rgba(244, 63, 94, 0.25), transparent 70%);
      border-color: var(--awaken-rose);
      box-shadow: 0 0 24px rgba(244, 63, 94, 0.35);
    }
    .victory-headline {
      font-size: 1.4rem;
      font-weight: 800;
      color: #ffffff;
      margin: 0 0 0.25rem;
      letter-spacing: 0.04em;
    }
    .victory-exercise-name {
      font-size: 0.95rem;
      color: var(--awaken-text-muted);
      margin-bottom: 1rem;
    }
    .mission-result-summary-card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 0.85rem 1.15rem;
      margin-bottom: 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .result-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.85rem;
    }
    .result-label {
      color: var(--awaken-text-muted);
    }
    .victory-xp-card {
      background: linear-gradient(135deg, rgba(234, 179, 8, 0.15), rgba(249, 115, 22, 0.15));
      border: 1.5px solid rgba(234, 179, 8, 0.4);
      border-radius: 16px;
      padding: 1.25rem;
      margin-bottom: 1.25rem;
      box-shadow: inset 0 0 16px rgba(234, 179, 8, 0.1);
    }
    .xp-earned-num {
      font-size: 2rem;
      font-weight: 900;
      color: #facc15;
      letter-spacing: 0.02em;
    }
    .xp-earned-label {
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #fde047;
      text-transform: uppercase;
      margin-top: 0.2rem;
    }
    .victory-stats-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
      margin-bottom: 1.25rem;
    }
    .stat-pill {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 0.6rem 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }
    .stat-pill .pill-label {
      font-size: 0.7rem;
      color: var(--awaken-text-muted);
    }
    .stat-pill .pill-val {
      font-size: 0.95rem;
      font-weight: 700;
      color: #ffffff;
    }
    .victory-message {
      font-size: 0.8rem;
      color: var(--awaken-text-dim, #64748b);
      font-style: italic;
      line-height: 1.5;
      margin: 0;
      padding: 0 0.5rem;
    }

    /* Floating 🤖 AI Gym Buddy Launcher */
    .floating-gym-buddy-container {
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      z-index: 999;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0.75rem;
      pointer-events: none;
    }
    .floating-robot-btn {
      pointer-events: auto;
      position: relative;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #0d1b2a 0%, #1e1b4b 50%, #0f172a 100%);
      border: 2px solid var(--awaken-cyan);
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(0, 242, 254, 0.35);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      outline: none;
    }
    .floating-robot-btn:hover {
      transform: translateY(-4px) scale(1.08);
      border-color: #38bdf8;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.7), 0 0 30px rgba(0, 242, 254, 0.55);
    }
    .floating-robot-btn.active {
      border-color: var(--awaken-purple);
      box-shadow: 0 0 25px rgba(139, 92, 246, 0.5);
    }
    .robot-avatar {
      font-size: 1.85rem;
      line-height: 1;
      filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4));
      animation: floatRobot 3s infinite ease-in-out;
    }
    @keyframes floatRobot {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-3px); }
    }
    .robot-glow {
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(0, 242, 254, 0.3) 0%, transparent 70%);
      opacity: 0.6;
      animation: pulseGlow 2s infinite ease-in-out;
      pointer-events: none;
    }
    @keyframes pulseGlow {
      0%, 100% { transform: scale(0.95); opacity: 0.4; }
      50% { transform: scale(1.15); opacity: 0.8; }
    }

    /* Periodic Temporary Speech Bubble */
    .gym-buddy-speech-bubble {
      pointer-events: auto;
      position: relative;
      background: rgba(13, 27, 42, 0.95);
      border: 1.5px solid rgba(0, 242, 254, 0.4);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      color: #ffffff;
      padding: 0.65rem 1rem;
      border-radius: 16px 16px 4px 16px;
      font-size: 0.85rem;
      font-weight: 600;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6), 0 0 16px rgba(0, 242, 254, 0.2);
      cursor: pointer;
      max-width: 240px;
      animation: speechBubblePop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
      transition: all 0.2s ease;
    }
    .gym-buddy-speech-bubble:hover {
      transform: translateY(-2px);
      border-color: var(--awaken-cyan);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.7), 0 0 20px rgba(0, 242, 254, 0.35);
    }
    @keyframes speechBubblePop {
      from { opacity: 0; transform: translateY(8px) scale(0.9); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .speech-arrow {
      position: absolute;
      bottom: -7px;
      right: 20px;
      width: 0;
      height: 0;
      border-left: 7px solid transparent;
      border-right: 7px solid transparent;
      border-top: 7px solid rgba(0, 242, 254, 0.4);
    }

    /* Rename Assistant Controls */
    .assistant-name-row {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }
    .btn-rename-assistant {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: var(--awaken-text-muted);
      padding: 0.2rem 0.5rem;
      border-radius: 6px;
      font-size: 0.72rem;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .btn-rename-assistant:hover {
      background: rgba(0, 242, 254, 0.15);
      border-color: var(--awaken-cyan);
      color: var(--awaken-cyan);
    }
    .assistant-rename-form {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      margin-bottom: 0.2rem;
    }
    .input-rename {
      height: 28px;
      padding: 0.2rem 0.6rem;
      font-size: 0.85rem;
      max-width: 140px;
    }

    /* AI Focus Mode Modal Backdrop (iOS Blur & Dim Effect) */
    .ai-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 8, 20, 0.72);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      z-index: 1000;
      animation: backdropFadeIn 0.25s ease;
    }
    @keyframes backdropFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    /* AI Modal Container & Card (Glassmorphic Assistant Panel) */
    .ai-modal-container {
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1001;
      padding: 1.5rem;
      pointer-events: none;
    }
    .ai-modal-card {
      pointer-events: auto;
      width: 100%;
      max-width: 520px;
      height: 640px;
      max-height: 88vh;
      background: rgba(5, 15, 30, 0.9);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      border: 1.5px solid rgba(0, 242, 254, 0.35);
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(0, 242, 254, 0.15);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes modalSlideUp {
      from { opacity: 0; transform: translateY(20px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* Modal Header */
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.02);
    }
    .modal-title-group {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }
    .modal-icon-badge {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: rgba(0, 242, 254, 0.12);
      border: 1px solid rgba(0, 242, 254, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
    }
    .modal-eyebrow {
      font-size: 0.675rem;
      font-weight: 700;
      color: var(--awaken-cyan);
      letter-spacing: 0.06em;
    }
    .modal-title {
      font-size: 1.15rem;
      margin: 0;
      font-family: var(--awaken-font-display);
      color: #ffffff;
    }
    .modal-subtitle {
      font-size: 0.75rem;
      color: var(--awaken-text-dim, #64748b);
      margin: 0;
    }
    .modal-header-actions {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }
    .btn-close-modal {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      font-size: 1rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    }
    .btn-close-modal:hover {
      background: rgba(239, 68, 68, 0.2);
      border-color: rgba(239, 68, 68, 0.5);
      color: #ffffff;
    }

    /* Modal Body & Custom Scroll */
    .modal-body {
      flex: 1;
      overflow-y: auto;
      padding: 1.25rem 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .modal-body::-webkit-scrollbar {
      width: 6px;
    }
    .modal-body::-webkit-scrollbar-thumb {
      background: rgba(0, 242, 254, 0.2);
      border-radius: 6px;
    }

    /* Empty State in Modal */
    .modal-empty-state {
      margin: auto 0;
      text-align: center;
      padding: 1.5rem 0.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
    }
    .empty-sparkle-icon {
      font-size: 2.2rem;
      margin-bottom: 0.25rem;
    }
    .modal-empty-state h3 {
      font-size: 1.15rem;
      color: #ffffff;
      margin: 0;
    }
    .empty-sub {
      font-size: 0.85rem;
      color: var(--awaken-text-muted);
      max-width: 400px;
      margin: 0;
      line-height: 1.5;
    }
    .modal-chips-container {
      margin-top: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      width: 100%;
    }
    .modal-chips-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      justify-content: center;
    }
    .prompt-chip {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(0, 242, 254, 0.2);
      color: var(--awaken-text-sub);
      padding: 0.45rem 0.85rem;
      border-radius: 9999px;
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.2s ease;
      text-align: left;
    }
    .prompt-chip:hover:not(:disabled) {
      background: rgba(0, 242, 254, 0.12);
      border-color: var(--awaken-cyan);
      color: #ffffff;
      transform: translateY(-1px);
    }

    /* Language Selector */
    .lang-selector-group {
      position: relative;
    }
    .lang-select-input {
      background: rgba(4, 16, 32, 0.85);
      border: 1px solid rgba(0, 242, 254, 0.3);
      color: var(--awaken-cyan);
      border-radius: 8px;
      padding: 0.35rem 0.65rem;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      outline: none;
      transition: all 0.2s ease;
    }
    .lang-select-input:hover, .lang-select-input:focus {
      border-color: var(--awaken-cyan);
      box-shadow: 0 0 10px rgba(0, 242, 254, 0.3);
    }
    .lang-select-input option {
      background: #0f172a;
      color: #ffffff;
    }

    /* Conversation Thread & Bubbles */
    .conversation-thread {
      display: flex;
      flex-direction: column;
      gap: 1.15rem;
    }
    .chat-bubble {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      max-width: 92%;
      animation: bubbleSlideIn 0.25s ease;
    }
    @keyframes bubbleSlideIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .user-bubble {
      align-self: flex-end;
      background: linear-gradient(135deg, rgba(0, 242, 254, 0.2), rgba(6, 182, 212, 0.15));
      border: 1px solid rgba(0, 242, 254, 0.4);
      padding: 0.85rem 1.15rem;
      border-radius: 18px 18px 4px 18px;
      color: #ffffff;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
    }
    .user-bubble .bubble-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      font-size: 0.72rem;
      color: var(--awaken-cyan);
      font-weight: 700;
    }
    .user-bubble .bubble-time {
      color: rgba(255, 255, 255, 0.5);
      font-weight: normal;
    }
    .user-bubble .bubble-text {
      font-size: 0.92rem;
      line-height: 1.45;
    }

    .assistant-bubble {
      align-self: flex-start;
      background: rgba(10, 24, 48, 0.88);
      border: 1.5px solid rgba(0, 242, 254, 0.25);
      padding: 1.15rem 1.35rem;
      border-radius: 18px 18px 18px 4px;
      color: #f1f5f9;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
      width: 100%;
    }
    .response-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      padding-bottom: 0.65rem;
      margin-bottom: 0.65rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .response-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.4rem;
      font-size: 0.72rem;
    }
    .provider-pill {
      background: rgba(0, 242, 254, 0.12);
      border: 1px solid rgba(0, 242, 254, 0.3);
      color: var(--awaken-cyan);
      padding: 0.15rem 0.5rem;
      border-radius: 9999px;
      font-weight: 700;
    }
    .lang-tag {
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.4);
      color: #fbbf24;
      padding: 0.12rem 0.45rem;
      border-radius: 9999px;
      font-weight: 700;
    }
    .topic-tag {
      background: rgba(139, 92, 246, 0.12);
      border: 1px solid rgba(139, 92, 246, 0.3);
      color: #c084fc;
      padding: 0.12rem 0.45rem;
      border-radius: 9999px;
    }
    .response-actions {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .btn-action-small {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: var(--awaken-text-sub);
      padding: 0.25rem 0.6rem;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
    }
    .btn-action-small:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
    }
    .btn-audio-action.active-audio {
      background: rgba(239, 68, 68, 0.2);
      border-color: rgba(239, 68, 68, 0.6);
      color: #fca5a5;
      animation: pulseAudio 1.5s infinite ease-in-out;
    }
    @keyframes pulseAudio {
      0%, 100% { box-shadow: 0 0 8px rgba(239, 68, 68, 0.3); }
      50% { box-shadow: 0 0 16px rgba(239, 68, 68, 0.6); }
    }

    .response-content {
      font-size: 0.88rem;
      line-height: 1.6;
      color: #e2e8f0;
    }
    .response-content h3 {
      margin: 0.8rem 0 0.4rem 0;
      font-size: 1.02rem;
      color: #38bdf8;
      font-family: var(--awaken-font-display);
    }
    .response-content ul {
      margin: 0.4rem 0 0.8rem 1.25rem;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .response-content li {
      line-height: 1.5;
    }
    .response-content strong {
      color: #ffffff;
    }

    /* Exercise Visual Diagram Card */
    .exercise-diagram-card {
      margin-top: 1rem;
      background: rgba(15, 23, 42, 0.95);
      border: 1.5px solid rgba(0, 242, 254, 0.3);
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
    }
    .diagram-header {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.6rem 0.9rem;
      background: rgba(0, 242, 254, 0.05);
      border-bottom: 1px solid rgba(0, 242, 254, 0.15);
    }
    .diagram-badge {
      font-size: 0.7rem;
      font-weight: 800;
      background: rgba(16, 185, 129, 0.2);
      border: 1px solid rgba(16, 185, 129, 0.5);
      color: #34d399;
      padding: 0.15rem 0.5rem;
      border-radius: 9999px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .diagram-title {
      font-size: 0.825rem;
      font-weight: 700;
      color: #f8fafc;
    }
    .diagram-img-wrapper {
      padding: 0.75rem;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0b1329;
    }
    .exercise-svg-img {
      max-width: 100%;
      height: auto;
      max-height: 240px;
      border-radius: 8px;
      object-fit: contain;
    }
    .diagram-footer {
      padding: 0.4rem 0.9rem;
      font-size: 0.72rem;
      color: var(--awaken-text-muted);
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      text-align: right;
    }

    /* Voice Recognition / Microphone Styles */
    .voice-listening-banner {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.4);
      color: #fca5a5;
      padding: 0.4rem 0.85rem;
      border-radius: 8px;
      font-size: 0.8rem;
      font-weight: 600;
      margin-bottom: 0.5rem;
      animation: bannerSlideDown 0.2s ease;
    }
    @keyframes bannerSlideDown {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .listening-wave-dot {
      width: 8px;
      height: 8px;
      background: #ef4444;
      border-radius: 50%;
      animation: pulseMicDot 1s infinite ease-in-out;
    }
    @keyframes pulseMicDot {
      0%, 100% { transform: scale(0.8); opacity: 0.5; }
      50% { transform: scale(1.4); opacity: 1; box-shadow: 0 0 10px #ef4444; }
    }

    .btn-mic {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #cbd5e1;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 0.95rem;
      transition: all 0.2s ease;
    }
    .btn-mic:hover {
      background: rgba(0, 242, 254, 0.15);
      border-color: var(--awaken-cyan);
      color: var(--awaken-cyan);
    }
    .btn-mic.listening {
      background: rgba(239, 68, 68, 0.25);
      border-color: #ef4444;
      color: #ffffff;
      animation: pulseMic 1.2s infinite ease-in-out;
    }
    @keyframes pulseMic {
      0%, 100% { box-shadow: 0 0 6px rgba(239, 68, 68, 0.4); }
      50% { box-shadow: 0 0 16px rgba(239, 68, 68, 0.8); }
    }
    .ai-search-capsule.listening {
      border-color: #ef4444;
      box-shadow: 0 0 20px rgba(239, 68, 68, 0.35);
    }
  `]
})
export class MemberDashboardComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private memberService = inject(MemberService);
  private fb = inject(FormBuilder);

  currentUser = this.authService.currentUser();
  isProfileComplete = this.authService.isProfileComplete;

  profile = signal<MemberProfileResponse | null>(null);
  bmi = signal<BmiResponse | null>(null);
  bodyFat = signal<BodyFatResponse | null>(null);
  nutrition = signal<NutritionRequirementResponse | null>(null);
  workoutPlans = signal<WorkoutPlanResponse[]>([]);
  dietPlans = signal<DietPlanResponse[]>([]);
  progressLogs = signal<ProgressLogResponse[]>([]);
  attendanceLogs = signal<AttendanceResponse[]>([]);
  paymentLogs = signal<PaymentResponse[]>([]);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);

  showProgressForm = signal<boolean>(false);
  isSubmittingProgress = signal<boolean>(false);
  progressSuccessMessage = signal<string | null>(null);
  progressErrorMessage = signal<string | null>(null);

  progressForm: FormGroup = this.fb.group({
    logDate: [new Date().toISOString().split('T')[0], [Validators.required]],
    weightKg: ['', [Validators.required, Validators.min(30), Validators.max(300)]],
    bodyFatPercent: ['', [Validators.min(3), Validators.max(60)]],
    notes: ['']
  });

  selectedAlgorithm: 'RULE_BASED' | 'DECISION_TREE' | 'RANDOM_FOREST' = 'RULE_BASED';
  isAiGenerating = signal<boolean>(false);
  isAiGeneratingWorkout = signal<boolean>(false);
  isAiGeneratingDiet = signal<boolean>(false);
  aiSuccessMessage = signal<string | null>(null);
  aiErrorMessage = signal<string | null>(null);

  currentWorkoutPlan = computed(() => {
    const plans = this.workoutPlans();
    if (!plans || plans.length === 0) return null;
    return plans.find((p) => p.isActive) || plans[0] || null;
  });

  currentDietPlan = computed(() => {
    const diets = this.dietPlans();
    if (!diets || diets.length === 0) return null;
    return diets.find((d) => d.isActive) || diets[0] || null;
  });

  // Gemini-Style AI Assistant / Search state & Modal Open State
  isAssistantOpen = signal<boolean>(false);
  aiAssistantName = signal<string>('Gym Buddy');
  isEditingAssistantName = signal<boolean>(false);
  customAssistantNameInput: string = '';
  gymBuddySpeechText = signal<string | null>(null);
  private speechTimer: any = null;
  private speechDurationTimer: any = null;
  private currentSpeechIndex: number = 0;
  private speechPhrases: string[] = [
    'Hey! 👋 What can I help you with?',
    'Need help with your workout? 💪',
    'How can I help you today? 🤖',
    'Ask me anything about fitness & nutrition! 🥗',
    'Need a quick form tip or routine advice? ⚡'
  ];

  selectedLanguage: string = 'AUTO';
  isListening = signal<boolean>(false);
  speechRecognitionSupported: boolean = false;
  private speechRecognition: any = null;

  speechSynthesisSupported: boolean = typeof window !== 'undefined' && 'speechSynthesis' in window;
  currentlySpeakingMessageId = signal<string | null>(null);

  aiSearchQuery: string = '';
  isSearchFocused: boolean = false;
  isAiSearching = signal<boolean>(false);
  conversationMessages = signal<AiChatMessage[]>([]);
  aiAssistantError = signal<string | null>(null);
  copySuccess = signal<boolean>(false);
  suggestedQueries: string[] = [
    'Proper way to do pushups',
    'How many calories are in 2 bananas?',
    'What can I do instead of fast running?',
    'How much water should I drink during a workout?',
    'What should I eat after strength training?',
    'Workout modifications for tall lifters',
    'How should I train my shoulders?',
    'Can I workout at home effectively?'
  ];

  // AWAKEN Surprise Workout Challenge state
  todayChallenge = signal<WorkoutChallengeResponse | null>(null);
  isChallengeModalOpen = signal<boolean>(false);
  isChallengeRevealed = signal<boolean>(false);
  isChallengeLoading = signal<boolean>(false);
  challengeActionError = signal<string | null>(null);
  challengeSuccessMessage = signal<string | null>(null);

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isAssistantOpen()) {
      this.closeAssistant();
    }
    if (this.isChallengeModalOpen()) {
      this.closeChallengeModal();
    }
  }

  toggleAssistant(): void {
    this.isAssistantOpen.update((v) => !v);
    if (this.isAssistantOpen()) {
      this.aiAssistantError.set(null);
    } else {
      this.stopVoiceFeatures();
    }
  }

  openAssistant(): void {
    this.isAssistantOpen.set(true);
    this.aiAssistantError.set(null);
  }

  closeAssistant(): void {
    this.stopVoiceFeatures();
    this.isAssistantOpen.set(false);
  }

  private stopVoiceFeatures(): void {
    if (this.isListening() && this.speechRecognition) {
      try {
        this.speechRecognition.stop();
      } catch {}
      this.isListening.set(false);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      this.currentlySpeakingMessageId.set(null);
    }
  }

  getLanguageLabel(): string {
    switch (this.selectedLanguage) {
      case 'HI': return 'Hindi (हिंदी)';
      case 'GU': return 'Gujarati (ગુજરાતી)';
      case 'HINGLISH': return 'Hinglish';
      case 'EN': return 'English';
      default: return 'English, Hindi, or Gujarati';
    }
  }

  private initSpeechRecognition(): void {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.speechRecognitionSupported = true;
      }
    }
  }

  toggleSpeechRecognition(): void {
    if (!this.speechRecognitionSupported) return;

    if (this.isListening()) {
      if (this.speechRecognition) {
        try {
          this.speechRecognition.stop();
        } catch {}
      }
      this.isListening.set(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      this.speechRecognition = new SpeechRecognition();
      this.speechRecognition.continuous = false;
      this.speechRecognition.interimResults = true;

      // Set recognition language
      if (this.selectedLanguage === 'HI' || this.selectedLanguage === 'HINGLISH') {
        this.speechRecognition.lang = 'hi-IN';
      } else if (this.selectedLanguage === 'GU') {
        this.speechRecognition.lang = 'gu-IN';
      } else {
        this.speechRecognition.lang = 'en-US';
      }

      this.speechRecognition.onstart = () => {
        this.isListening.set(true);
        this.aiAssistantError.set(null);
      };

      this.speechRecognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          this.aiSearchQuery = transcript;
        }
      };

      this.speechRecognition.onerror = (event: any) => {
        this.isListening.set(false);
        if (event?.error === 'not-allowed') {
          this.aiAssistantError.set('Microphone permission was denied. Please allow microphone access in your browser settings.');
        }
      };

      this.speechRecognition.onend = () => {
        this.isListening.set(false);
      };

      this.speechRecognition.start();
    } catch (err) {
      console.warn('Failed to start speech recognition', err);
      this.isListening.set(false);
    }
  }

  toggleSpeechOutput(msg: AiChatMessage): void {
    if (!this.speechSynthesisSupported || typeof window === 'undefined') return;

    if (this.currentlySpeakingMessageId() === msg.id) {
      window.speechSynthesis.cancel();
      this.currentlySpeakingMessageId.set(null);
      return;
    }

    window.speechSynthesis.cancel();

    // Clean markdown, symbols, and formatting tokens for smooth verbal delivery
    const cleanText = msg.text
      .replace(/###|##|#/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/^[•\-]\s+/gm, '')
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);

    if (msg.language === 'HI' || msg.language === 'HINGLISH') {
      utterance.lang = 'hi-IN';
    } else if (msg.language === 'GU') {
      utterance.lang = 'gu-IN';
    } else {
      utterance.lang = 'en-US';
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      this.currentlySpeakingMessageId.set(null);
    };

    utterance.onerror = () => {
      this.currentlySpeakingMessageId.set(null);
    };

    this.currentlySpeakingMessageId.set(msg.id);
    window.speechSynthesis.speak(utterance);
  }

  // ---------- Challenge Actions ----------
  customCompletedQuantity: number = 0;

  loadTodayChallenge(): void {
    this.isChallengeLoading.set(true);
    this.memberService.getTodayChallenge().subscribe({
      next: (res) => {
        this.todayChallenge.set(res);
        this.isChallengeLoading.set(false);
        this.customCompletedQuantity = res.completedQuantity ?? (res.currentProgress || res.targetValue || 0);
        if (res.status !== 'PENDING') {
          this.isChallengeRevealed.set(true);
        }
      },
      error: (err) => {
        this.isChallengeLoading.set(false);
        console.warn('Could not load daily challenge', err);
      }
    });
  }

  openChallengeModal(): void {
    this.isChallengeModalOpen.set(true);
    this.challengeActionError.set(null);
    if (!this.todayChallenge()) {
      this.loadTodayChallenge();
    } else {
      const ch = this.todayChallenge();
      if (ch) {
        this.customCompletedQuantity = ch.completedQuantity ?? (ch.currentProgress || ch.targetValue || 0);
      }
    }
  }

  closeChallengeModal(): void {
    this.isChallengeModalOpen.set(false);
  }

  revealChallenge(): void {
    this.isChallengeRevealed.set(true);
  }

  acceptTodayChallenge(): void {
    const ch = this.todayChallenge();
    if (!ch) return;
    this.isChallengeLoading.set(true);
    this.challengeActionError.set(null);
    this.memberService.acceptChallenge(ch.id).subscribe({
      next: (res) => {
        this.todayChallenge.set(res);
        this.customCompletedQuantity = res.targetValue;
        this.isChallengeLoading.set(false);
      },
      error: (err) => {
        this.isChallengeLoading.set(false);
        this.challengeActionError.set(err.error?.message || 'Could not accept challenge.');
      }
    });
  }

  addChallengeProgress(increment: number): void {
    const ch = this.todayChallenge();
    if (!ch) return;
    const newProgress = Math.min(ch.currentProgress + increment, ch.targetValue);
    this.customCompletedQuantity = newProgress;
    this.updateChallengeProgressValue(newProgress);
  }

  setChallengeMax(): void {
    const ch = this.todayChallenge();
    if (!ch) return;
    this.customCompletedQuantity = ch.targetValue;
    this.updateChallengeProgressValue(ch.targetValue);
  }

  private updateChallengeProgressValue(val: number): void {
    const ch = this.todayChallenge();
    if (!ch) return;
    this.challengeActionError.set(null);
    this.memberService.updateChallengeProgress(ch.id, val).subscribe({
      next: (res) => {
        this.todayChallenge.set(res);
      },
      error: (err) => {
        this.challengeActionError.set(err.error?.message || 'Failed to update challenge progress.');
      }
    });
  }

  getPreviewPercentage(ch: WorkoutChallengeResponse): number {
    if (!ch || ch.targetValue <= 0) return 0;
    const val = Math.max(0, Math.min(this.customCompletedQuantity || 0, ch.targetValue));
    return Math.min(100, Math.round((val / ch.targetValue) * 100));
  }

  submitChallengeResult(): void {
    const ch = this.todayChallenge();
    if (!ch) return;
    const val = Math.max(0, Math.min(Number(this.customCompletedQuantity) || 0, ch.targetValue));
    this.isChallengeLoading.set(true);
    this.challengeActionError.set(null);
    this.memberService.submitChallengeResult(ch.id, val).subscribe({
      next: (res) => {
        this.todayChallenge.set(res);
        this.isChallengeLoading.set(false);
      },
      error: (err) => {
        this.isChallengeLoading.set(false);
        this.challengeActionError.set(err.error?.message || 'Could not submit challenge result.');
      }
    });
  }

  completeTodayChallenge(): void {
    const ch = this.todayChallenge();
    if (!ch) return;
    this.isChallengeLoading.set(true);
    this.challengeActionError.set(null);
    this.memberService.completeChallenge(ch.id).subscribe({
      next: (res) => {
        this.todayChallenge.set(res);
        this.isChallengeLoading.set(false);
      },
      error: (err) => {
        this.isChallengeLoading.set(false);
        this.challengeActionError.set(err.error?.message || 'Could not complete challenge.');
      }
    });
  }

  getProgressPercent(ch: WorkoutChallengeResponse): number {
    if (!ch || ch.targetValue <= 0) return 0;
    return Math.min(100, Math.round((ch.currentProgress / ch.targetValue) * 100));
  }

  get userInitials(): string {
    const name = this.currentUser?.fullName || 'Member';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  askAiAssistant(): void {
    const q = this.aiSearchQuery.trim();
    if (!q) return;

    // Stop listening if currently in voice input
    if (this.isListening() && this.speechRecognition) {
      try {
        this.speechRecognition.stop();
      } catch {}
      this.isListening.set(false);
    }

    // Ensure the modal is open when asking
    this.openAssistant();

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: AiChatMessage = {
      id: 'u-' + Date.now(),
      sender: 'user',
      text: q,
      timestamp: timeStr
    };

    // Immediately append user question to conversation history
    this.conversationMessages.update((msgs) => [...msgs, userMsg]);
    this.aiSearchQuery = '';
    this.isAiSearching.set(true);
    this.aiAssistantError.set(null);

    this.memberService.askAiAssistant({
      query: q,
      language: this.selectedLanguage
    }).subscribe({
      next: (res) => {
        this.isAiSearching.set(false);
        const assistantMsg: AiChatMessage = {
          id: 'a-' + Date.now(),
          sender: 'assistant',
          text: res.response,
          provider: res.provider,
          keyTopics: res.keyTopics,
          language: res.language,
          imageUrl: res.imageUrl,
          imageTitle: res.imageTitle,
          imageType: res.imageType,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        this.conversationMessages.update((msgs) => [...msgs, assistantMsg]);
      },
      error: (err) => {
        this.isAiSearching.set(false);
        this.aiAssistantError.set(
          err.error?.message || 'Unable to connect to GymAI Assistant. Please check backend connectivity.'
        );
      }
    });
  }

  selectSuggestedQuery(q: string): void {
    this.aiSearchQuery = q;
    this.askAiAssistant();
  }

  clearConversation(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      this.currentlySpeakingMessageId.set(null);
    }
    this.conversationMessages.set([]);
    this.aiAssistantError.set(null);
  }

  copyMessageText(text: string): void {
    if (text && navigator?.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        this.copySuccess.set(true);
        setTimeout(() => this.copySuccess.set(false), 2000);
      });
    }
  }

  formatAiResponse(text?: string): string {
    if (!text) return '';
    // Clean, safe markdown-to-HTML parser for bullet lists, bold text, headers, and line breaks
    let formatted = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Headers (### Header)
    formatted = formatted.replace(/^###\s*(.+)$/gm, '<h3>$1</h3>');
    formatted = formatted.replace(/^##\s*(.+)$/gm, '<h3>$1</h3>');

    // Bold (**text**)
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Bullet points (• or -)
    formatted = formatted.replace(/^[•\-]\s+(.+)$/gm, '<li>$1</li>');

    // Wrap consecutive <li> into <ul>
    formatted = formatted.replace(/(<li>.*?<\/li>)+/gs, '<ul>$&</ul>');

    // Line breaks
    formatted = formatted.replace(/\n\n/g, '<br/>');

    return formatted;
  }

  ngOnInit(): void {
    this.initSpeechRecognition();
    this.loadDashboardData();
    this.startSpeechBubbleCycle();
  }

  ngOnDestroy(): void {
    if (this.speechTimer) clearInterval(this.speechTimer);
    if (this.speechDurationTimer) clearTimeout(this.speechDurationTimer);
    this.stopVoiceFeatures();
  }

  startSpeechBubbleCycle(): void {
    // Initial friendly greeting sequence 2.5 seconds after loading
    setTimeout(() => this.triggerTwoStepSpeechSequence(), 2500);
    // Recurring subtle reminder every 28 seconds
    this.speechTimer = setInterval(() => {
      if (!this.isAssistantOpen()) {
        this.triggerTwoStepSpeechSequence();
      }
    }, 28000);
  }

  triggerTwoStepSpeechSequence(): void {
    if (this.isAssistantOpen()) return;
    const name = this.aiAssistantName() || 'your AI Gym Buddy';
    
    // Step 1: Greeting with custom name (1.5 seconds)
    this.gymBuddySpeechText.set(`Hi! I'm ${name} 👋`);
    
    if (this.speechDurationTimer) clearTimeout(this.speechDurationTimer);
    this.speechDurationTimer = setTimeout(() => {
      // Step 2: Collapse briefly (1.0 second pause)
      this.gymBuddySpeechText.set(null);
      
      this.speechDurationTimer = setTimeout(() => {
        if (this.isAssistantOpen()) return;
        // Step 3: Action prompt (1.5 seconds)
        const followUps = [
          'What can I help you with? 💬',
          'Need help with your workout? 💪',
          'Ask me about workout splits or diet! 🥗',
          'How can I help you today? 🤖'
        ];
        const nextPrompt = followUps[this.currentSpeechIndex % followUps.length];
        this.currentSpeechIndex++;
        this.gymBuddySpeechText.set(nextPrompt);
        
        // Step 4: Collapse back to clean robot icon
        this.speechDurationTimer = setTimeout(() => {
          this.gymBuddySpeechText.set(null);
        }, 1600);
      }, 1000);
    }, 1600);
  }

  startEditingAssistantName(): void {
    this.customAssistantNameInput = this.aiAssistantName() || 'Gym Buddy';
    this.isEditingAssistantName.set(true);
  }

  cancelEditingAssistantName(): void {
    this.isEditingAssistantName.set(false);
  }

  saveAssistantName(): void {
    const name = this.customAssistantNameInput.trim() || 'Gym Buddy';
    this.memberService.updateAiAssistantName(name).subscribe({
      next: () => {
        this.aiAssistantName.set(name);
        this.isEditingAssistantName.set(false);
        if (this.profile()) {
          this.profile.update((p) => (p ? { ...p, aiAssistantName: name } : null));
        }
      },
      error: () => {
        this.aiAssistantName.set(name);
        this.isEditingAssistantName.set(false);
      }
    });
  }

  loadDashboardData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.memberService.getProfile().subscribe({
      next: (prof) => {
        this.profile.set(prof);
        if (prof && prof.aiAssistantName) {
          this.aiAssistantName.set(prof.aiAssistantName);
        }
        const hasCompleteData = !!(prof && prof.heightCm && prof.weightKg);
        this.authService.setProfileComplete(hasCompleteData);

        if (hasCompleteData) {
          this.loadCalculators();
        }

        this.loadPlans();
        this.loadProgress();
        this.loadAttendance();
        this.loadPayments();
        this.loadTodayChallenge();
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        if (err.status === 404) {
          this.authService.setProfileComplete(false);
          this.loadPlans();
          this.loadProgress();
          this.loadAttendance();
          this.loadPayments();
          this.loadTodayChallenge();
        } else {
          this.errorMessage.set('Could not load dashboard information. Please verify your connection.');
        }
      }
    });
  }

  loadCalculators(): void {
    this.memberService.getBmi().subscribe({
      next: (b: BmiResponse) => this.bmi.set(b),
      error: () => {}
    });

    this.memberService.getBodyFat().subscribe({
      next: (bf: BodyFatResponse) => this.bodyFat.set(bf),
      error: () => {}
    });

    this.memberService.getNutritionRequirements().subscribe({
      next: (n: NutritionRequirementResponse) => this.nutrition.set(n),
      error: () => {}
    });
  }

  loadPlans(): void {
    this.memberService.getMyWorkoutPlans().subscribe({
      next: (plans: WorkoutPlanResponse[]) => this.workoutPlans.set(plans || []),
      error: () => this.workoutPlans.set([])
    });

    this.memberService.getMyDietPlans().subscribe({
      next: (diets: DietPlanResponse[]) => this.dietPlans.set(diets || []),
      error: () => this.dietPlans.set([])
    });
  }

  loadProgress(): void {
    this.memberService.getMyProgressHistory().subscribe({
      next: (logs: ProgressLogResponse[]) => this.progressLogs.set(logs || []),
      error: () => this.progressLogs.set([])
    });
  }

  loadAttendance(): void {
    this.memberService.getMyAttendance().subscribe({
      next: (att: AttendanceResponse[]) => this.attendanceLogs.set(att || []),
      error: () => this.attendanceLogs.set([])
    });
  }

  loadPayments(): void {
    this.memberService.getMyPayments().subscribe({
      next: (pays: PaymentResponse[]) => this.paymentLogs.set(pays || []),
      error: () => this.paymentLogs.set([])
    });
  }

  toggleProgressForm(): void {
    this.showProgressForm.update((v) => !v);
    this.progressSuccessMessage.set(null);
    this.progressErrorMessage.set(null);
  }

  submitProgressLog(): void {
    if (this.progressForm.invalid) {
      this.progressForm.markAllAsTouched();
      return;
    }

    this.isSubmittingProgress.set(true);
    this.progressSuccessMessage.set(null);
    this.progressErrorMessage.set(null);

    const formVal = this.progressForm.value;
    this.memberService
      .addProgressLog({
        logDate: formVal.logDate,
        weightKg: Number(formVal.weightKg),
        bodyFatPercent: formVal.bodyFatPercent ? Number(formVal.bodyFatPercent) : undefined,
        notes: formVal.notes || undefined
      })
      .subscribe({
        next: () => {
          this.isSubmittingProgress.set(false);
          this.progressSuccessMessage.set('Progress entry recorded successfully!');
          this.loadProgress();
          if (this.isProfileComplete()) {
            this.loadCalculators();
          }
          this.progressForm.patchValue({
            weightKg: '',
            bodyFatPercent: '',
            notes: ''
          });
        },
        error: (err) => {
          this.isSubmittingProgress.set(false);
          this.progressErrorMessage.set(err.error?.message || 'Failed to save progress entry.');
        }
      });
  }

  generateAiWorkout(): void {
    if (this.isAiGenerating() || this.isAiGeneratingWorkout()) {
      return;
    }
    this.isAiGeneratingWorkout.set(true);
    this.isAiGenerating.set(true);
    this.aiSuccessMessage.set(null);
    this.aiErrorMessage.set(null);

    this.memberService.generateAiWorkout({ algorithm: this.selectedAlgorithm }).subscribe({
      next: () => {
        this.isAiGeneratingWorkout.set(false);
        this.isAiGenerating.set(false);
        this.aiSuccessMessage.set('AI Workout routine generated and saved to your plans!');
        this.loadPlans();
      },
      error: (err: any) => {
        this.isAiGeneratingWorkout.set(false);
        this.isAiGenerating.set(false);
        this.aiErrorMessage.set(
          err.error?.message || 'AI workout service is not reachable. You can request a manual plan from your trainer.'
        );
      }
    });
  }

  generateAiDiet(): void {
    if (this.isAiGenerating() || this.isAiGeneratingDiet()) {
      return;
    }
    this.isAiGeneratingDiet.set(true);
    this.isAiGenerating.set(true);
    this.aiSuccessMessage.set(null);
    this.aiErrorMessage.set(null);

    this.memberService.generateAiDiet({ algorithm: this.selectedAlgorithm }).subscribe({
      next: () => {
        this.isAiGeneratingDiet.set(false);
        this.isAiGenerating.set(false);
        this.aiSuccessMessage.set('AI Diet plan generated and saved to your nutrition log!');
        this.loadPlans();
      },
      error: (err: any) => {
        this.isAiGeneratingDiet.set(false);
        this.isAiGenerating.set(false);
        this.aiErrorMessage.set(
          err.error?.message || 'AI diet service is not reachable. You can request a manual plan from your trainer.'
        );
      }
    });
  }

  getBmiBadgeClass(category?: string): string {
    if (!category) return 'badge-neutral';
    const cat = category.toLowerCase();
    if (cat.includes('normal')) return 'badge-normal';
    if (cat.includes('underweight') || cat.includes('overweight')) return 'badge-warn';
    return 'badge-danger';
  }
}
