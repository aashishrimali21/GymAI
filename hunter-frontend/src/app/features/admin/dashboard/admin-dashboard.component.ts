import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { AdminService } from '../../../core/services/admin.service';
import {
  DashboardStatsResponse,
  MemberSummaryResponse,
  TrainerSummaryResponse,
  MembershipPlanResponse,
  PagedResponse
} from '../../../core/models/admin.models';
import { WorkoutChallengeResponse } from '../../../core/models/member.models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="dashboard-wrapper">
      <div class="dashboard-container">
        
        <!-- Top Admin Header -->
        <header class="dashboard-header awaken-card">
          <div class="user-greeting">
            <div class="avatar-circle">{{ userInitials }}</div>
            <div class="user-details">
              <h1>AWAKEN Governance & Operations Center</h1>
              <div class="user-meta-tags">
                <span class="meta-tag">{{ currentUser?.email }}</span>
                <span class="awaken-badge awaken-badge-purple">SYSTEM ADMINISTRATOR</span>
              </div>
            </div>
          </div>
          <div class="header-actions">
            <button class="awaken-btn awaken-btn-outline" (click)="refreshAll()">↻ Refresh System Metrics</button>
          </div>
        </header>

        <!-- KPI Analytics Stats Grid -->
        <section class="kpi-grid">
          <div class="kpi-card awaken-card awaken-card-interactive">
            <div class="kpi-icon">👥</div>
            <div class="kpi-content">
              <span class="kpi-label">Gym Members</span>
              <h3 class="kpi-value">{{ stats()?.totalMembers ?? 0 }}</h3>
              <span class="kpi-subtext">{{ stats()?.activeMembers ?? 0 }} Active Accounts</span>
            </div>
          </div>

          <div class="kpi-card awaken-card awaken-card-interactive">
            <div class="kpi-icon">🏋️</div>
            <div class="kpi-content">
              <span class="kpi-label">Staff Coaches</span>
              <h3 class="kpi-value">{{ stats()?.totalTrainers ?? 0 }}</h3>
              <span class="kpi-subtext">Certified Trainers</span>
            </div>
          </div>

          <div class="kpi-card awaken-card awaken-card-interactive">
            <div class="kpi-icon">🎫</div>
            <div class="kpi-content">
              <span class="kpi-label">Active Memberships</span>
              <h3 class="kpi-value">{{ stats()?.activeMemberships ?? 0 }}</h3>
              <span class="kpi-subtext">Current Subscriptions</span>
            </div>
          </div>

          <div class="kpi-card awaken-card awaken-card-interactive">
            <div class="kpi-icon">⏳</div>
            <div class="kpi-content">
              <span class="kpi-label">Expired Plans</span>
              <h3 class="kpi-value">{{ stats()?.expiredMemberships ?? 0 }}</h3>
              <span class="kpi-subtext">Pending Renewal</span>
            </div>
          </div>

          <div class="kpi-card awaken-card awaken-card-interactive">
            <div class="kpi-icon">📋</div>
            <div class="kpi-content">
              <span class="kpi-label">Membership Tiers</span>
              <h3 class="kpi-value">{{ stats()?.totalMembershipPlans ?? 0 }}</h3>
              <span class="kpi-subtext">Catalog Offerings</span>
            </div>
          </div>
        </section>

        <!-- Global Alerts -->
        @if (globalSuccessMessage()) {
          <div class="awaken-alert awaken-alert-success">
            <span>✓ {{ globalSuccessMessage() }}</span>
          </div>
        }
        @if (globalErrorMessage()) {
          <div class="awaken-alert awaken-alert-error">
            <span>⚠️ {{ globalErrorMessage() }}</span>
            <button class="awaken-btn awaken-btn-danger" (click)="refreshAll()">Retry</button>
          </div>
        }

        <!-- Navigation Tabs -->
        <nav class="tab-nav">
          <button class="tab-btn" [class.active]="activeTab === 'MEMBERS'" (click)="setTab('MEMBERS')">
            👥 Member Management
          </button>
          <button class="tab-btn" [class.active]="activeTab === 'TRAINERS'" (click)="setTab('TRAINERS')">
            🏋️ Coach Roster & Workload
          </button>
          <button class="tab-btn" [class.active]="activeTab === 'PLANS'" (click)="setTab('PLANS')">
            🎫 Membership Plans Catalog
          </button>
          <button class="tab-btn" [class.active]="activeTab === 'AI_MODELS'" (click)="setTab('AI_MODELS')">
            🤖 AI Model Management
          </button>
          <button class="tab-btn" [class.active]="activeTab === 'MISSIONS'" (click)="setTab('MISSIONS')">
            ⚡ Surprise Mission Submissions
          </button>
        </nav>

        <!-- Loading State -->
        @if (isLoading()) {
          <div class="loading-container">
            <div class="awaken-spinner"></div>
            <p>Loading administration data...</p>
          </div>
        }

        @if (!isLoading()) {
          <!-- TAB 1: MEMBERS MANAGEMENT -->
          @if (activeTab === 'MEMBERS') {
            <section class="section-block">
              <div class="section-header">
                <div>
                  <h2>All Registered Members</h2>
                  <p class="section-subtext">Governance of gym member accounts, coach assignments, assigned AI models, and subscriptions</p>
                </div>
                <span class="awaken-badge awaken-badge-cyan">{{ membersPage()?.totalElements ?? 0 }} total members</span>
              </div>

              <!-- Assign Trainer Drawer (if selected) -->
              @if (assigningMember()) {
                <div class="assign-drawer awaken-card">
                  <h4>Assign Coach to: <span>{{ assigningMember()?.fullName }}</span></h4>
                  <div class="assign-inputs">
                    <select [(ngModel)]="selectedTrainerId" class="awaken-select trainer-select">
                      <option [ngValue]="null">-- Select a Staff Coach --</option>
                      @for (t of allTrainersList(); track (t.userId || t.id)) {
                        <option [ngValue]="t.userId || t.id">
                          {{ t.fullName }} ({{ t.specialization || 'General' }} • {{ t.assignedMemberCount }} assigned)
                        </option>
                      }
                    </select>
                    <button class="awaken-btn awaken-btn-primary" [disabled]="!selectedTrainerId || isAssigning()" (click)="submitTrainerAssignment()">
                      {{ isAssigning() ? 'Assigning...' : 'Confirm Assignment →' }}
                    </button>
                    <button class="awaken-btn awaken-btn-secondary" (click)="cancelAssigning()">Cancel</button>
                  </div>
                </div>
              }

              <!-- Assign AI Model Drawer (if selected) -->
              @if (assigningModelMember()) {
                <div class="assign-drawer awaken-card" style="border-left: 3px solid var(--awaken-purple);">
                  <h4>Assign AI Recommendation Model to: <span>{{ assigningModelMember()?.fullName }}</span></h4>
                  <div class="assign-inputs">
                    <select [(ngModel)]="selectedModelAlgorithm" class="awaken-select trainer-select">
                      <option value="RULE_BASED">Rule-Based Expert Engine (Heuristic Rules)</option>
                      <option value="DECISION_TREE">Decision Tree Classifier (Supervised ML)</option>
                      <option value="RANDOM_FOREST">Random Forest Ensemble (Bagged Multi-Tree ML)</option>
                    </select>
                    <button class="awaken-btn awaken-btn-primary" [disabled]="isAssigningModel()" (click)="submitModelAssignment()">
                      {{ isAssigningModel() ? 'Updating Model...' : 'Apply Model to Member →' }}
                    </button>
                    <button class="awaken-btn awaken-btn-secondary" (click)="cancelAssignModel()">Cancel</button>
                  </div>
                </div>
              }

              <div class="awaken-card table-card">
                <table class="awaken-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Goal & Diet</th>
                      <th>Assigned Coach</th>
                      <th>AI Model</th>
                      <th>Membership</th>
                      <th>Account Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (m of membersPage()?.content; track (m.userId || m.id)) {
                      <tr>
                        <td>
                          <div class="user-cell">
                            <strong>{{ m.fullName }}</strong>
                            <span class="cell-sub">{{ m.email }}</span>
                            @if (m.phone || m.phoneNumber) {
                              <span class="cell-phone">{{ m.phone || m.phoneNumber }}</span>
                            }
                          </div>
                        </td>
                        <td>
                          <span class="goal-tag">{{ m.fitnessGoal || 'Not set' }}</span>
                          @if (m.dietaryPreference) {
                            <span class="cell-sub" style="display:block; margin-top:2px; font-size:0.75rem;">🥗 {{ m.dietaryPreference }}</span>
                          }
                        </td>
                        <td>
                          @if (m.assignedTrainerName) {
                            <span class="awaken-badge awaken-badge-emerald">{{ m.assignedTrainerName }}</span>
                          } @else {
                            <span class="unassigned-text">Unassigned</span>
                          }
                        </td>
                        <td>
                          <span class="awaken-badge awaken-badge-purple">
                            {{ m.assignedAiModel === 'RANDOM_FOREST' ? 'Random Forest' : (m.assignedAiModel === 'DECISION_TREE' ? 'Decision Tree' : 'Rule-Based') }}
                          </span>
                        </td>
                        <td>
                          @if (m.membershipPlanName) {
                            <span>{{ m.membershipPlanName }} ({{ m.membershipStatus }})</span>
                          } @else {
                            <span class="unassigned-text">None Active</span>
                          }
                        </td>
                        <td>
                          <span class="awaken-badge" [class.awaken-badge-emerald]="m.isActive" [class.awaken-badge-rose]="!m.isActive">
                            {{ m.isActive ? 'Active' : 'Disabled' }}
                          </span>
                        </td>
                        <td>
                          <div class="action-btn-group">
                            <button class="awaken-btn awaken-btn-outline btn-xs" (click)="startAssignModel(m)" title="Configure Member AI Engine">
                              🤖 Model
                            </button>
                            <button class="awaken-btn awaken-btn-outline btn-xs" (click)="startAssignTrainer(m)">
                              Coach
                            </button>
                            <button
                              class="awaken-btn btn-xs"
                              [class.awaken-btn-danger]="m.isActive"
                              [class.awaken-btn-primary]="!m.isActive"
                              (click)="toggleMemberStatus(m)"
                            >
                              {{ m.isActive ? 'Deactivate' : 'Activate' }}
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- Pagination Controls -->
              @if (membersPage() && membersPage()!.totalPages > 1) {
                <div class="pagination-bar">
                  <button
                    class="awaken-btn awaken-btn-secondary btn-sm"
                    [disabled]="membersCurrentPage === 0"
                    (click)="loadMembers(membersCurrentPage - 1)"
                  >
                    ← Previous
                  </button>
                  <span class="page-indicator">
                    Page {{ membersCurrentPage + 1 }} of {{ membersPage()!.totalPages }}
                  </span>
                  <button
                    class="awaken-btn awaken-btn-secondary btn-sm"
                    [disabled]="membersPage()!.last"
                    (click)="loadMembers(membersCurrentPage + 1)"
                  >
                    Next →
                  </button>
                </div>
              }
            </section>
          }

          <!-- TAB 2: TRAINERS MANAGEMENT -->
          @if (activeTab === 'TRAINERS') {
            <section class="section-block">
              <div class="section-header">
                <div>
                  <h2>Staff Coach Roster & Workload</h2>
                  <p class="section-subtext">Certified training personnel, specialization profiles, and assigned member quotas</p>
                </div>
                <div class="action-btn-group" style="align-items: center;">
                  <span class="awaken-badge awaken-badge-purple">{{ trainersPage()?.totalElements ?? 0 }} total coaches</span>
                  <button class="awaken-btn awaken-btn-primary" (click)="toggleTrainerForm()">
                    {{ showTrainerForm() ? '✕ Close Form' : '+ Add New Trainer' }}
                  </button>
                </div>
              </div>

              <!-- New Trainer Drawer -->
              @if (showTrainerForm()) {
                <div class="plan-form-card awaken-card">
                  <h3>Provision New Certified Trainer Account</h3>
                  <form [formGroup]="trainerForm" (ngSubmit)="submitNewTrainer()">
                    <div class="form-row">
                      <div class="awaken-form-group col-half">
                        <label for="trainerFullName" class="awaken-label">Full Name *</label>
                        <input id="trainerFullName" type="text" formControlName="fullName" class="awaken-input" placeholder="e.g. Vikram Singh" />
                      </div>
                      <div class="awaken-form-group col-half">
                        <label for="trainerEmail" class="awaken-label">Email Address *</label>
                        <input id="trainerEmail" type="email" formControlName="email" class="awaken-input" placeholder="e.g. vikram.trainer@gymai.com" />
                      </div>
                    </div>

                    <div class="form-row">
                      <div class="awaken-form-group col-half">
                        <label for="trainerPassword" class="awaken-label">Password *</label>
                        <input id="trainerPassword" type="password" formControlName="password" class="awaken-input" placeholder="At least 8 characters" />
                      </div>
                      <div class="awaken-form-group col-half">
                        <label for="trainerPhone" class="awaken-label">Phone Number</label>
                        <input id="trainerPhone" type="tel" formControlName="phone" class="awaken-input" placeholder="e.g. 9876543210" />
                      </div>
                    </div>

                    <div class="form-row">
                      <div class="awaken-form-group col-half">
                        <label for="trainerSpecialization" class="awaken-label">Specialization</label>
                        <input id="trainerSpecialization" type="text" formControlName="specialization" class="awaken-input" placeholder="e.g. Strength & HIIT, Bodybuilding" />
                      </div>
                      <div class="awaken-form-group col-half">
                        <label for="trainerExperienceYears" class="awaken-label">Experience (Years)</label>
                        <input id="trainerExperienceYears" type="number" formControlName="experienceYears" class="awaken-input" placeholder="e.g. 5" />
                      </div>
                    </div>

                    <div class="awaken-form-group">
                      <label for="trainerBio" class="awaken-label">Professional Bio</label>
                      <textarea id="trainerBio" formControlName="bio" class="awaken-input" rows="3" placeholder="Brief professional background, certifications, and coaching philosophy..."></textarea>
                    </div>

                    <button type="submit" class="awaken-btn awaken-btn-primary" [disabled]="trainerForm.invalid || isSavingTrainer()">
                      {{ isSavingTrainer() ? 'Creating Trainer Account...' : 'Create Trainer Account →' }}
                    </button>
                  </form>
                </div>
              }

              <div class="awaken-card table-card">
                <table class="awaken-table">
                  <thead>
                    <tr>
                      <th>Coach</th>
                      <th>Specialization</th>
                      <th>Experience</th>
                      <th>Client Workload</th>
                      <th>Account Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (t of trainersPage()?.content; track (t.userId || t.id)) {
                      <tr>
                        <td>
                          <div class="user-cell">
                            <strong>{{ t.fullName }}</strong>
                            <span class="cell-sub">{{ t.email }}</span>
                          </div>
                        </td>
                        <td>
                          <span class="spec-tag">{{ t.specialization || 'General Fitness' }}</span>
                        </td>
                        <td>{{ t.experienceYears != null ? t.experienceYears + ' yrs' : '-' }}</td>
                        <td>
                          <span class="load-pill awaken-badge awaken-badge-cyan">
                            {{ t.assignedMemberCount }} Assigned
                          </span>
                        </td>
                        <td>
                          <span class="awaken-badge" [class.awaken-badge-emerald]="t.isActive" [class.awaken-badge-rose]="!t.isActive">
                            {{ t.isActive ? 'Active' : 'Disabled' }}
                          </span>
                        </td>
                        <td>
                          <button
                            class="awaken-btn btn-xs"
                            [class.awaken-btn-danger]="t.isActive"
                            [class.awaken-btn-primary]="!t.isActive"
                            (click)="toggleTrainerStatus(t)"
                          >
                            {{ t.isActive ? 'Deactivate' : 'Activate' }}
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- Pagination Controls -->
              @if (trainersPage() && trainersPage()!.totalPages > 1) {
                <div class="pagination-bar">
                  <button
                    class="awaken-btn awaken-btn-secondary btn-sm"
                    [disabled]="trainersCurrentPage === 0"
                    (click)="loadTrainers(trainersCurrentPage - 1)"
                  >
                    ← Previous
                  </button>
                  <span class="page-indicator">
                    Page {{ trainersCurrentPage + 1 }} of {{ trainersPage()!.totalPages }}
                  </span>
                  <button
                    class="awaken-btn awaken-btn-secondary btn-sm"
                    [disabled]="trainersPage()!.last"
                    (click)="loadTrainers(trainersCurrentPage + 1)"
                  >
                    Next →
                  </button>
                </div>
              }
            </section>
          }

          <!-- TAB 3: MEMBERSHIP PLANS CATALOG -->
          @if (activeTab === 'PLANS') {
            <section class="section-block">
              <div class="section-header">
                <div>
                  <h2>Membership Plans Catalog</h2>
                  <p class="section-subtext">Manage subscription tiers, validity duration, and pricing options</p>
                </div>
                <button class="awaken-btn awaken-btn-primary" (click)="togglePlanForm()">
                  {{ showPlanForm() ? '✕ Close Form' : '+ Add New Plan Tier' }}
                </button>
              </div>

              <!-- New Plan Drawer -->
              @if (showPlanForm()) {
                <div class="plan-form-card awaken-card">
                  <h3>Create New Membership Tier</h3>
                  <form [formGroup]="planForm" (ngSubmit)="submitNewPlan()">
                    <div class="form-row">
                      <div class="awaken-form-group col-half">
                        <label for="planName" class="awaken-label">Plan Name *</label>
                        <input id="planName" type="text" formControlName="planName" class="awaken-input" placeholder="e.g. 6-Month Elite Training" />
                      </div>
                      <div class="awaken-form-group col-quarter">
                        <label for="durationDays" class="awaken-label">Duration (Days) *</label>
                        <input id="durationDays" type="number" formControlName="durationDays" class="awaken-input" placeholder="e.g. 180" />
                      </div>
                      <div class="awaken-form-group col-quarter">
                        <label for="price" class="awaken-label">Price (₹) *</label>
                        <input id="price" type="number" step="0.01" formControlName="price" class="awaken-input" placeholder="e.g. 8999" />
                      </div>
                    </div>
                    <div class="awaken-form-group">
                      <label for="description" class="awaken-label">Plan Benefits & Description</label>
                      <input id="description" type="text" formControlName="description" class="awaken-input" placeholder="e.g. Full facility access, trainer guidance, and locker room amenities" />
                    </div>

                    <button type="submit" class="awaken-btn awaken-btn-primary" [disabled]="planForm.invalid || isSavingPlan()">
                      {{ isSavingPlan() ? 'Saving Plan...' : 'Publish Membership Tier →' }}
                    </button>
                  </form>
                </div>
              }

              <!-- Plans Grid -->
              <div class="plans-grid">
                @for (plan of plansList(); track plan.planId) {
                  <div class="plan-card awaken-card awaken-card-interactive" [class.plan-inactive]="!plan.isActive">
                    <div class="plan-header">
                      <h4>{{ plan.planName }}</h4>
                      <span class="awaken-badge" [class.awaken-badge-emerald]="plan.isActive" [class.awaken-badge-rose]="!plan.isActive">
                        {{ plan.isActive ? 'Active' : 'Deactivated' }}
                      </span>
                    </div>
                    <div class="plan-pricing">
                      <span class="price-val">₹{{ plan.price }}</span>
                      <span class="duration-val">/ {{ plan.durationDays }} days</span>
                    </div>
                    <p class="plan-desc">{{ plan.description || 'Full facility gym access and biometric tracking features.' }}</p>
                    <div class="plan-actions">
                      @if (plan.isActive) {
                        <button class="awaken-btn awaken-btn-danger btn-xs" (click)="deactivatePlan(plan.planId)">
                          Deactivate Plan
                        </button>
                      } @else {
                        <span class="disabled-label">Archived Tier</span>
                      }
                    </div>
                  </div>
                }
              </div>
            </section>
          }

          <!-- TAB 4: AI MODEL MANAGEMENT -->
          @if (activeTab === 'AI_MODELS') {
            <section class="section-block">
              <div class="section-header">
                <div>
                  <h2>🤖 AI Model Architecture & Member Assignment</h2>
                  <p class="section-subtext">Governance of machine learning recommendation models and per-member algorithm assignment</p>
                </div>
                <span class="awaken-badge awaken-badge-purple">3 Production Engines</span>
              </div>

              <!-- Available Model Cards Grid -->
              <div class="plans-grid" style="margin-bottom: 2rem;">
                <div class="plan-card awaken-card" style="border-top: 3px solid var(--awaken-cyan);">
                  <div class="plan-header">
                    <h4>Rule-Based Expert Engine</h4>
                    <span class="awaken-badge awaken-badge-cyan">Expert System</span>
                  </div>
                  <div class="plan-pricing">
                    <span class="price-val" style="font-size: 1.15rem; color: var(--awaken-cyan);">Deterministic Logic</span>
                  </div>
                  <p class="plan-desc">
                    Deterministic rule tree evaluating BMI, fitness goals, and training experience with zero stochastic variance. Optimal for beginners and safety baselines.
                  </p>
                </div>

                <div class="plan-card awaken-card" style="border-top: 3px solid var(--awaken-emerald);">
                  <div class="plan-header">
                    <h4>Decision Tree Classifier</h4>
                    <span class="awaken-badge awaken-badge-emerald">Supervised ML</span>
                  </div>
                  <div class="plan-pricing">
                    <span class="price-val" style="font-size: 1.15rem; color: var(--awaken-emerald);">Interpretable Tree</span>
                  </div>
                  <p class="plan-desc">
                    Trained scikit-learn tree classifying biometric vectors (height, weight, activity, goals) into optimized split patterns and caloric targets.
                  </p>
                </div>

                <div class="plan-card awaken-card" style="border-top: 3px solid var(--awaken-purple);">
                  <div class="plan-header">
                    <h4>Random Forest Ensemble</h4>
                    <span class="awaken-badge awaken-badge-purple">Ensemble ML</span>
                  </div>
                  <div class="plan-pricing">
                    <span class="price-val" style="font-size: 1.15rem; color: var(--awaken-purple);">Bagged Multi-Tree</span>
                  </div>
                  <p class="plan-desc">
                    Multi-tree bagged ensemble minimizing prediction variance for progressive overload splits, macronutrient balance, and metabolic adaptations.
                  </p>
                </div>
              </div>

              <!-- Member Model Allocation Roster -->
              <div class="section-header" style="margin-top: 1.5rem;">
                <div>
                  <h3>Member Algorithm Assignment Roster</h3>
                  <p class="section-subtext">Click any algorithm to instantly change the active recommendation model for that member</p>
                </div>
              </div>

              <div class="awaken-card table-card">
                <table class="awaken-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Biometrics & Goal</th>
                      <th>Diet Preference</th>
                      <th>Current AI Model</th>
                      <th>Quick Switch Algorithm</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (m of membersPage()?.content; track (m.userId || m.id)) {
                      <tr>
                        <td>
                          <div class="user-cell">
                            <strong>{{ m.fullName }}</strong>
                            <span class="cell-sub">{{ m.email }}</span>
                          </div>
                        </td>
                        <td>
                          <span class="goal-tag">{{ m.fitnessGoal || 'Not set' }}</span>
                        </td>
                        <td>
                          <span class="cell-sub">{{ m.dietaryPreference || 'NON_VEGETARIAN' }}</span>
                        </td>
                        <td>
                          <span class="awaken-badge awaken-badge-purple">
                            {{ m.assignedAiModel === 'RANDOM_FOREST' ? 'Random Forest' : (m.assignedAiModel === 'DECISION_TREE' ? 'Decision Tree' : 'Rule-Based') }}
                          </span>
                        </td>
                        <td>
                          <div class="action-btn-group">
                            <button
                              class="awaken-btn btn-xs"
                              [class.awaken-btn-primary]="m.assignedAiModel === 'RULE_BASED' || !m.assignedAiModel"
                              [class.awaken-btn-outline]="m.assignedAiModel !== 'RULE_BASED' && m.assignedAiModel"
                              (click)="quickAssignModel(m, 'RULE_BASED')"
                            >
                              Rule-Based
                            </button>
                            <button
                              class="awaken-btn btn-xs"
                              [class.awaken-btn-primary]="m.assignedAiModel === 'DECISION_TREE'"
                              [class.awaken-btn-outline]="m.assignedAiModel !== 'DECISION_TREE'"
                              (click)="quickAssignModel(m, 'DECISION_TREE')"
                            >
                              Decision Tree
                            </button>
                            <button
                              class="awaken-btn btn-xs"
                              [class.awaken-btn-primary]="m.assignedAiModel === 'RANDOM_FOREST'"
                              [class.awaken-btn-outline]="m.assignedAiModel !== 'RANDOM_FOREST'"
                              (click)="quickAssignModel(m, 'RANDOM_FOREST')"
                            >
                              Random Forest
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          }

          <!-- TAB 5: SURPRISE MISSIONS GOVERNANCE -->
          @if (activeTab === 'MISSIONS') {
            <section class="section-block">
              <div class="section-header">
                <div>
                  <h2>⚡ AWAKEN Surprise Workout Mission Submissions</h2>
                  <p class="section-subtext">Gym-wide audit of daily conditioning challenge completion rates, assigned coaches, and rewarded XP</p>
                </div>
                <span class="awaken-badge awaken-badge-cyan">{{ challengeResults().length }} total submissions</span>
              </div>

              @if (challengeResults().length === 0) {
                <div class="empty-box awaken-card">
                  <div class="empty-icon">⚡</div>
                  <p>No workout mission submissions recorded across the gym yet.</p>
                </div>
              } @else {
                <div class="awaken-card table-card">
                  <table class="awaken-table">
                    <thead>
                      <tr>
                        <th>Submission Date</th>
                        <th>Member</th>
                        <th>Assigned Coach</th>
                        <th>Mission Title</th>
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
                          <td>
                            <strong>{{ res.memberName || ('Member #' + res.memberId) }}</strong>
                          </td>
                          <td>
                            <span class="cell-sub">{{ res.trainerName || 'Unassigned' }}</span>
                          </td>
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
        }

      </div>
    </div>
  `,
  styles: [`
    .dashboard-wrapper {
      min-height: calc(100vh - 160px);
      padding: 2rem 1.5rem 4rem;
      background: radial-gradient(circle at top center, rgba(139, 92, 246, 0.04) 0%, transparent 60%);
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

    /* KPI Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1.25rem;
    }
    .kpi-card {
      display: flex;
      align-items: center;
      gap: 1.15rem;
      padding: 1.35rem;
    }
    .kpi-icon {
      font-size: 2.2rem;
    }
    .kpi-content {
      display: flex;
      flex-direction: column;
    }
    .kpi-label {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--awaken-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .kpi-value {
      margin: 0.15rem 0;
      font-size: 1.85rem;
      font-family: var(--awaken-font-display);
      font-weight: 800;
      color: #ffffff;
    }
    .kpi-subtext {
      font-size: 0.75rem;
      color: var(--awaken-cyan);
    }

    /* Navigation Tabs */
    .tab-nav {
      display: flex;
      gap: 0.5rem;
      border-bottom: 1px solid var(--awaken-border);
      padding-bottom: 0.75rem;
      overflow-x: auto;
    }
    .tab-btn {
      background: transparent;
      border: 1px solid transparent;
      padding: 0.6rem 1.15rem;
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
      color: var(--awaken-purple);
      background: rgba(139, 92, 246, 0.12);
      border-color: rgba(139, 92, 246, 0.3);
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

    /* Assign Drawer */
    .assign-drawer {
      border-color: rgba(0, 242, 254, 0.3);
      padding: 1.5rem;
    }
    .assign-drawer h4 {
      margin: 0 0 0.85rem 0;
      font-size: 1.05rem;
    }
    .assign-drawer span {
      color: var(--awaken-cyan);
    }
    .assign-inputs {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      flex-wrap: wrap;
    }
    .trainer-select {
      flex: 1;
      min-width: 250px;
    }

    /* Tables */
    .table-card {
      padding: 0;
      overflow-x: auto;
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
      white-space: nowrap;
    }
    .awaken-table td {
      padding: 0.85rem 1.25rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      color: var(--awaken-text-sub);
      font-size: 0.875rem;
    }
    .awaken-table tr:hover td {
      background: rgba(255, 255, 255, 0.02);
    }
    .user-cell {
      display: flex;
      flex-direction: column;
    }
    .cell-sub {
      font-size: 0.78rem;
      color: var(--awaken-text-muted);
    }
    .cell-phone {
      font-size: 0.75rem;
      color: var(--awaken-text-dim);
    }
    .goal-tag, .spec-tag {
      background: var(--awaken-bg-elevated);
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      font-size: 0.78rem;
      border: 1px solid var(--awaken-border);
    }
    .unassigned-text {
      color: var(--awaken-text-dim);
      font-style: italic;
    }
    .action-btn-group {
      display: flex;
      gap: 0.4rem;
    }
    .btn-xs {
      padding: 0.3rem 0.65rem;
      font-size: 0.75rem;
    }
    .btn-sm {
      padding: 0.4rem 0.85rem;
      font-size: 0.825rem;
    }

    /* Pagination */
    .pagination-bar {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 1rem;
      margin-top: 1rem;
    }
    .page-indicator {
      font-size: 0.85rem;
      color: var(--awaken-text-muted);
    }

    /* Plan Form and Grid */
    .plan-form-card {
      border-color: rgba(0, 242, 254, 0.3);
      padding: 1.75rem;
    }
    .plan-form-card h3 {
      margin: 0 0 1.25rem 0;
      font-size: 1.15rem;
    }
    .plans-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.25rem;
    }
    .plan-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1rem;
      padding: 1.5rem;
    }
    .plan-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .plan-header h4 {
      margin: 0;
      font-size: 1.15rem;
      color: #ffffff;
    }
    .plan-pricing {
      display: flex;
      align-items: baseline;
      gap: 0.4rem;
    }
    .price-val {
      font-family: var(--awaken-font-display);
      font-size: 1.85rem;
      font-weight: 800;
      color: var(--awaken-emerald);
    }
    .duration-val {
      font-size: 0.85rem;
      color: var(--awaken-text-muted);
    }
    .plan-desc {
      margin: 0;
      font-size: 0.85rem;
      color: var(--awaken-text-sub);
      line-height: 1.4;
    }
    .plan-actions {
      border-top: 1px solid var(--awaken-border);
      padding-top: 0.85rem;
    }
    .disabled-label {
      font-size: 0.78rem;
      color: var(--awaken-text-dim);
      font-style: italic;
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

    /* Helpers */
    .form-row {
      display: flex;
      gap: 1rem;
    }
    .col-half {
      flex: 2;
    }
    .col-quarter {
      flex: 1;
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
    @media (max-width: 768px) {
      .form-row {
        flex-direction: column;
        gap: 0;
      }
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private adminService = inject(AdminService);
  private fb = inject(FormBuilder);

  readonly currentUser = this.authService.currentUser();

  readonly stats = signal<DashboardStatsResponse | null>(null);
  readonly membersPage = signal<PagedResponse<MemberSummaryResponse> | null>(null);
  readonly trainersPage = signal<PagedResponse<TrainerSummaryResponse> | null>(null);
  readonly allTrainersList = signal<TrainerSummaryResponse[]>([]);
  readonly plansList = signal<MembershipPlanResponse[]>([]);
  readonly challengeResults = signal<WorkoutChallengeResponse[]>([]);

  readonly isLoading = signal<boolean>(true);
  readonly globalSuccessMessage = signal<string | null>(null);
  readonly globalErrorMessage = signal<string | null>(null);

  activeTab: 'MEMBERS' | 'TRAINERS' | 'PLANS' | 'AI_MODELS' | 'MISSIONS' = 'MEMBERS';

  membersCurrentPage = 0;
  trainersCurrentPage = 0;

  assigningMember = signal<MemberSummaryResponse | null>(null);
  selectedTrainerId: number | null = null;
  isAssigning = signal<boolean>(false);

  assigningModelMember = signal<MemberSummaryResponse | null>(null);
  selectedModelAlgorithm: 'RULE_BASED' | 'DECISION_TREE' | 'RANDOM_FOREST' = 'RANDOM_FOREST';
  isAssigningModel = signal<boolean>(false);

  showPlanForm = signal<boolean>(false);
  isSavingPlan = signal<boolean>(false);

  showTrainerForm = signal<boolean>(false);
  isSavingTrainer = signal<boolean>(false);

  trainerForm: FormGroup = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    phone: ['', [Validators.pattern(/^[0-9]{10}$/)]],
    specialization: ['General Fitness'],
    experienceYears: [1, [Validators.min(0)]],
    bio: ['']
  });

  planForm: FormGroup = this.fb.group({
    planName: ['', [Validators.required]],
    durationDays: [30, [Validators.required, Validators.min(1)]],
    price: [1999, [Validators.required, Validators.min(0)]],
    description: ['']
  });

  get userInitials(): string {
    const name = this.currentUser?.fullName || 'Admin';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  ngOnInit(): void {
    this.refreshAll();
  }

  setTab(tab: 'MEMBERS' | 'TRAINERS' | 'PLANS' | 'AI_MODELS' | 'MISSIONS'): void {
    this.activeTab = tab;
    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);
    if (tab === 'MISSIONS') {
      this.loadMissions();
    }
  }

  refreshAll(): void {
    this.isLoading.set(true);
    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);

    this.adminService.getDashboardStats().subscribe({
      next: (data) => this.stats.set(data),
      error: (err) => this.globalErrorMessage.set(err.error?.message || 'Failed to load stats')
    });

    this.loadMembers(0);
    this.loadTrainers(0);
    this.loadPlans();
    this.loadMissions();
  }

  loadMissions(): void {
    this.adminService.getAllChallengeResults().subscribe({
      next: (data) => this.challengeResults.set(data || []),
      error: (err) => console.warn('Could not load challenge results', err)
    });
  }

  loadMembers(page: number): void {
    this.membersCurrentPage = page;
    this.adminService.getAllMembers(page, 10).subscribe({
      next: (data) => {
        this.membersPage.set(data);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  loadTrainers(page: number): void {
    this.trainersCurrentPage = page;
    this.adminService.getAllTrainers(page, 10).subscribe({
      next: (data) => {
        this.trainersPage.set(data);
        this.allTrainersList.set(data.content || []);
      },
      error: () => {}
    });
  }

  loadPlans(): void {
    this.adminService.getAllMembershipPlans().subscribe({
      next: (plans) => this.plansList.set(plans || []),
      error: () => {}
    });
  }

  startAssignTrainer(member: MemberSummaryResponse): void {
    this.assigningMember.set(member);
    this.selectedTrainerId = null;
    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);
  }

  cancelAssigning(): void {
    this.assigningMember.set(null);
    this.selectedTrainerId = null;
  }

  submitTrainerAssignment(): void {
    const member = this.assigningMember();
    const mId = member?.userId || member?.id;
    if (!mId || !this.selectedTrainerId) return;

    this.isAssigning.set(true);
    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);

    this.adminService.assignTrainer(mId, this.selectedTrainerId).subscribe({
      next: (res) => {
        this.isAssigning.set(false);
        this.globalSuccessMessage.set(res.message || 'Trainer successfully assigned!');
        this.cancelAssigning();
        this.loadMembers(this.membersCurrentPage);
        this.loadTrainers(this.trainersCurrentPage);
      },
      error: (err) => {
        this.isAssigning.set(false);
        this.globalErrorMessage.set(err.error?.message || 'Failed to assign trainer.');
      }
    });
  }

  startAssignModel(member: MemberSummaryResponse): void {
    this.assigningModelMember.set(member);
    const curr = member.assignedAiModel;
    if (curr === 'DECISION_TREE' || curr === 'RANDOM_FOREST' || curr === 'RULE_BASED') {
      this.selectedModelAlgorithm = curr;
    } else {
      this.selectedModelAlgorithm = 'RANDOM_FOREST';
    }
    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);
  }

  cancelAssignModel(): void {
    this.assigningModelMember.set(null);
  }

  submitModelAssignment(): void {
    const member = this.assigningModelMember();
    const mId = member?.userId || member?.id;
    if (!mId || !this.selectedModelAlgorithm) return;

    this.isAssigningModel.set(true);
    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);

    this.adminService.assignAiModelToMember(mId, this.selectedModelAlgorithm).subscribe({
      next: (res) => {
        this.isAssigningModel.set(false);
        this.globalSuccessMessage.set(res.message || 'AI Model assigned to member successfully!');
        this.cancelAssignModel();
        this.loadMembers(this.membersCurrentPage);
      },
      error: (err) => {
        this.isAssigningModel.set(false);
        this.globalErrorMessage.set(err.error?.message || 'Failed to assign AI model.');
      }
    });
  }

  quickAssignModel(member: MemberSummaryResponse, algorithm: string): void {
    const mId = member.userId || member.id;
    if (!mId) return;

    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);

    this.adminService.assignAiModelToMember(mId, algorithm).subscribe({
      next: (res) => {
        this.globalSuccessMessage.set(`AI Model set to ${algorithm} for ${member.fullName}!`);
        this.loadMembers(this.membersCurrentPage);
      },
      error: (err) => {
        this.globalErrorMessage.set(err.error?.message || 'Failed to update AI model.');
      }
    });
  }

  toggleMemberStatus(member: MemberSummaryResponse): void {
    const mId = member.userId || member.id;
    if (!mId) return;

    const newStatus = !member.isActive;
    this.adminService.updateMemberStatus(mId, newStatus).subscribe({
      next: (res) => {
        this.globalSuccessMessage.set(res.message || `Member account status updated.`);
        this.loadMembers(this.membersCurrentPage);
        this.adminService.getDashboardStats().subscribe((s) => this.stats.set(s));
      },
      error: (err) => {
        this.globalErrorMessage.set(err.error?.message || 'Failed to update member status.');
      }
    });
  }

  toggleTrainerStatus(trainer: TrainerSummaryResponse): void {
    const tId = trainer.userId || trainer.id;
    if (!tId) return;

    const newStatus = !trainer.isActive;
    this.adminService.updateTrainerStatus(tId, newStatus).subscribe({
      next: (res) => {
        this.globalSuccessMessage.set(res.message || `Trainer account status updated.`);
        this.loadTrainers(this.trainersCurrentPage);
      },
      error: (err) => {
        this.globalErrorMessage.set(err.error?.message || 'Failed to update trainer status.');
      }
    });
  }

  toggleTrainerForm(): void {
    this.showTrainerForm.update((v) => !v);
  }

  submitNewTrainer(): void {
    if (this.trainerForm.invalid) return;

    this.isSavingTrainer.set(true);
    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);

    const val = this.trainerForm.value;
    this.adminService
      .createTrainer({
        fullName: val.fullName,
        email: val.email,
        password: val.password,
        phone: val.phone || undefined,
        specialization: val.specialization || undefined,
        experienceYears: val.experienceYears != null && val.experienceYears !== '' ? Number(val.experienceYears) : undefined,
        bio: val.bio || undefined
      })
      .subscribe({
        next: (created) => {
          this.isSavingTrainer.set(false);
          this.globalSuccessMessage.set(`Trainer '${created.fullName}' account created successfully! Credentials: ${created.email}`);
          this.showTrainerForm.set(false);
          this.trainerForm.reset({ specialization: 'General Fitness', experienceYears: 1 });
          this.loadTrainers(this.trainersCurrentPage);
          this.adminService.getDashboardStats().subscribe((s) => this.stats.set(s));
        },
        error: (err) => {
          this.isSavingTrainer.set(false);
          this.globalErrorMessage.set(err.error?.message || 'Failed to create trainer account.');
        }
      });
  }

  togglePlanForm(): void {
    this.showPlanForm.update((v) => !v);
  }

  submitNewPlan(): void {
    if (this.planForm.invalid) return;

    this.isSavingPlan.set(true);
    this.globalSuccessMessage.set(null);
    this.globalErrorMessage.set(null);

    const val = this.planForm.value;
    this.adminService
      .createMembershipPlan({
        planName: val.planName,
        durationDays: Number(val.durationDays),
        price: Number(val.price),
        description: val.description || undefined
      })
      .subscribe({
        next: (created) => {
          this.isSavingPlan.set(false);
          this.globalSuccessMessage.set(`Membership plan '${created.planName}' created successfully!`);
          this.showPlanForm.set(false);
          this.planForm.reset({ durationDays: 30, price: 1999 });
          this.loadPlans();
          this.adminService.getDashboardStats().subscribe((s) => this.stats.set(s));
        },
        error: (err) => {
          this.isSavingPlan.set(false);
          this.globalErrorMessage.set(err.error?.message || 'Failed to create membership plan.');
        }
      });
  }

  deactivatePlan(planId?: number): void {
    if (!planId) return;
    this.adminService.deactivateMembershipPlan(planId).subscribe({
      next: (res) => {
        this.globalSuccessMessage.set(res.message || 'Membership plan deactivated.');
        this.loadPlans();
      },
      error: (err) => {
        this.globalErrorMessage.set(err.error?.message || 'Failed to deactivate plan.');
      }
    });
  }
}
