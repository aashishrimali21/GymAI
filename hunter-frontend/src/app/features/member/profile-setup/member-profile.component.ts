import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { MemberService } from '../../../core/services/member.service';
import { AuthService } from '../../../core/services/auth.service';
import { MemberProfileResponse } from '../../../core/models/member.models';

@Component({
  selector: 'app-member-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="profile-page-wrapper">
      <div class="profile-card awaken-card">
        <!-- Header -->
        <div class="profile-header">
          <div class="header-badge awaken-badge awaken-badge-cyan">MEMBER PROFILE</div>
          <h2>Fitness Profile Calibration</h2>
          <p class="subtitle">
            Provide genuine biometric parameters to calibrate BMI, caloric targets, body fat estimation, and AI recommendations.
          </p>
        </div>

        <!-- Incomplete Notice Prompt -->
        @if (isIncompletePrompt) {
          <div class="awaken-alert awaken-alert-error">
            <span>⚠️ Please complete your fitness profile below to unlock health calculators and personalized training routines.</span>
          </div>
        }

        <!-- Error Alert -->
        @if (errorMessage) {
          <div class="awaken-alert awaken-alert-error">
            <span>⚠️ {{ errorMessage }}</span>
          </div>
        }

        <!-- Success Alert -->
        @if (successMessage) {
          <div class="awaken-alert awaken-alert-success">
            <div>
              <strong>✓ Profile saved successfully!</strong>
              <p class="success-hint">Your fitness parameters are now active. Calculators and training routines are unlocked.</p>
              <div class="success-actions">
                <a routerLink="/member/dashboard" class="awaken-btn awaken-btn-primary">Go to Dashboard →</a>
              </div>
            </div>
          </div>
        }

        <!-- Profile Form -->
        <form [formGroup]="profileForm" (ngSubmit)="onSubmit()">
          <!-- Physical Metrics Row -->
          <div class="form-row">
            <div class="awaken-form-group col-half">
              <label for="dateOfBirth" class="awaken-label">Date of Birth *</label>
              <input
                id="dateOfBirth"
                type="date"
                formControlName="dateOfBirth"
                class="awaken-input"
                [class.invalid]="isFieldInvalid('dateOfBirth')"
              />
              @if (isFieldInvalid('dateOfBirth')) {
                <span class="field-error">Date of birth is required</span>
              }
            </div>

            <div class="awaken-form-group col-half">
              <label for="gender" class="awaken-label">Gender *</label>
              <select id="gender" formControlName="gender" class="awaken-select" [class.invalid]="isFieldInvalid('gender')">
                <option value="" disabled>Select Gender</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
              @if (isFieldInvalid('gender')) {
                <span class="field-error">Gender is required</span>
              }
            </div>
          </div>

          <!-- Body Measurements Row -->
          <div class="form-row">
            <div class="awaken-form-group col-half">
              <label for="heightCm" class="awaken-label">Height (cm) *</label>
              <input
                id="heightCm"
                type="number"
                step="0.1"
                placeholder="e.g. 175"
                formControlName="heightCm"
                class="awaken-input"
                [class.invalid]="isFieldInvalid('heightCm')"
              />
              @if (isFieldInvalid('heightCm')) {
                <span class="field-error">Height must be between 100 - 250 cm</span>
              }
            </div>

            <div class="awaken-form-group col-half">
              <label for="weightKg" class="awaken-label">Weight (kg) *</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                placeholder="e.g. 72"
                formControlName="weightKg"
                class="awaken-input"
                [class.invalid]="isFieldInvalid('weightKg')"
              />
              @if (isFieldInvalid('weightKg')) {
                <span class="field-error">Weight must be between 30 - 300 kg</span>
              }
            </div>
          </div>

          <!-- Activity Level -->
          <div class="awaken-form-group">
            <label for="activityLevel" class="awaken-label">Activity Level *</label>
            <select id="activityLevel" formControlName="activityLevel" class="awaken-select" [class.invalid]="isFieldInvalid('activityLevel')">
              <option value="" disabled>Select Activity Level</option>
              <option value="SEDENTARY">Sedentary (Little or no physical exercise)</option>
              <option value="LIGHT">Lightly Active (Light exercise 1-3 days/week)</option>
              <option value="MODERATE">Moderately Active (Moderate exercise 3-5 days/week)</option>
              <option value="ACTIVE">Very Active (Intense exercise 6-7 days/week)</option>
              <option value="VERY_ACTIVE">Extremely Active (Athletic training / physical job)</option>
            </select>
            @if (isFieldInvalid('activityLevel')) {
              <span class="field-error">Activity level is required</span>
            }
          </div>

          <!-- Fitness Goal -->
          <div class="awaken-form-group">
            <label for="fitnessGoal" class="awaken-label">Primary Fitness Goal *</label>
            <select id="fitnessGoal" formControlName="fitnessGoal" class="awaken-select" [class.invalid]="isFieldInvalid('fitnessGoal')">
              <option value="" disabled>Select Fitness Goal</option>
              <option value="WEIGHT_LOSS">Weight Loss (Fat reduction & lean conditioning)</option>
              <option value="WEIGHT_GAIN">Weight Gain (Increase overall body mass)</option>
              <option value="MUSCLE_GAIN">Muscle Gain (Hypertrophy & strength building)</option>
              <option value="MAINTENANCE">Maintenance (Maintain current body weight)</option>
              <option value="ENDURANCE">Endurance (Stamina & cardiovascular capacity)</option>
            </select>
            @if (isFieldInvalid('fitnessGoal')) {
              <span class="field-error">Fitness goal is required</span>
            }
          </div>

          <!-- Dietary Preference -->
          <div class="awaken-form-group">
            <label for="dietaryPreference" class="awaken-label">Dietary Preference *</label>
            <select id="dietaryPreference" formControlName="dietaryPreference" class="awaken-select">
              <option value="NON_VEGETARIAN">Non-Vegetarian (Includes meats, poultry, fish, eggs, dairy)</option>
              <option value="VEGETARIAN">Vegetarian (Plant-based & dairy; strictly NO meat/fish/chicken)</option>
              <option value="EGGETARIAN">Eggetarian (Vegetarian + Eggs/Egg whites)</option>
              <option value="VEGAN">Vegan (100% Plant-based; strictly NO dairy or animal products)</option>
            </select>
          </div>

          <!-- AI Assistant Name -->
          <div class="awaken-form-group">
            <label for="aiAssistantName" class="awaken-label">AI Gym Buddy Name (Optional)</label>
            <input
              id="aiAssistantName"
              type="text"
              maxlength="50"
              placeholder="e.g. Gym Buddy, Aria, FitBot"
              formControlName="aiAssistantName"
              class="awaken-input"
            />
          </div>

          <!-- Medical Conditions -->
          <div class="awaken-form-group">
            <label for="medicalConditions" class="awaken-label">Medical Conditions / Injuries (Optional)</label>
            <textarea
              id="medicalConditions"
              rows="3"
              formControlName="medicalConditions"
              class="awaken-textarea"
              placeholder="e.g. Lower back stiffness, asthma, hypertension, or none"
            ></textarea>
            <p class="field-hint">Note: Health notes are used solely to tailor exercise suggestions and prevent contraindicated movements. Automated routines do not constitute medical advice.</p>
          </div>

          <!-- Submit Button -->
          <button type="submit" class="awaken-btn awaken-btn-primary btn-block" [disabled]="profileForm.invalid || isLoading">
            @if (isLoading) {
              <span>Calibrating Profile...</span>
            } @else {
              <span>Save & Calibrate Fitness Profile →</span>
            }
          </button>
        </form>

        <div class="profile-footer">
          <a routerLink="/member/dashboard" class="back-link">← Return to Dashboard</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-page-wrapper {
      min-height: calc(100vh - 160px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 3rem 1.5rem;
      background: radial-gradient(circle at top center, rgba(0, 242, 254, 0.04) 0%, transparent 70%);
    }
    .profile-card {
      width: 100%;
      max-width: 620px;
      padding: 2.75rem 2.25rem;
      border: 1px solid var(--awaken-border);
      background: var(--awaken-bg-card);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-radius: var(--awaken-radius-lg);
      box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.6);
    }
    .profile-header {
      text-align: center;
      margin-bottom: 2rem;
    }
    .header-badge {
      margin-bottom: 0.6rem;
    }
    .profile-header h2 {
      margin: 0;
      font-size: 1.85rem;
      font-family: var(--awaken-font-display);
      color: #ffffff;
    }
    .subtitle {
      margin-top: 0.5rem;
      color: var(--awaken-text-muted);
      font-size: 0.9rem;
      line-height: 1.5;
    }
    .form-row {
      display: flex;
      gap: 1rem;
    }
    .col-half {
      flex: 1;
    }
    .field-error {
      display: block;
      color: #f87171;
      font-size: 0.78rem;
      margin-top: 0.3rem;
    }
    .field-hint {
      display: block;
      color: var(--awaken-text-dim);
      font-size: 0.78rem;
      margin-top: 0.35rem;
      line-height: 1.4;
    }
    input.invalid, select.invalid {
      border-color: #ef4444;
    }
    .btn-block {
      width: 100%;
      padding: 0.85rem;
      font-size: 1rem;
      margin-top: 0.75rem;
    }
    .success-hint {
      margin: 0.35rem 0 0.75rem 0;
      font-size: 0.85rem;
      color: #a7f3d0;
    }
    .success-actions {
      margin-top: 0.5rem;
    }
    .profile-footer {
      text-align: center;
      margin-top: 2rem;
      border-top: 1px solid var(--awaken-border);
      padding-top: 1.25rem;
    }
    .back-link {
      color: var(--awaken-text-muted);
      text-decoration: none;
      font-size: 0.875rem;
      font-weight: 500;
      transition: var(--awaken-transition);
    }
    .back-link:hover {
      color: var(--awaken-cyan);
    }
    @media (max-width: 600px) {
      .form-row {
        flex-direction: column;
        gap: 0;
      }
    }
  `]
})
export class MemberProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private memberService = inject(MemberService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  errorMessage: string | null = null;
  successMessage: string | null = null;
  isIncompletePrompt = false;
  isLoading = false;

  profileForm: FormGroup = this.fb.group({
    dateOfBirth: ['', [Validators.required]],
    gender: ['', [Validators.required]],
    heightCm: ['', [Validators.required, Validators.min(100), Validators.max(250)]],
    weightKg: ['', [Validators.required, Validators.min(30), Validators.max(300)]],
    activityLevel: ['', [Validators.required]],
    fitnessGoal: ['', [Validators.required]],
    dietaryPreference: ['NON_VEGETARIAN', [Validators.required]],
    aiAssistantName: ['Gym Buddy'],
    medicalConditions: ['']
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['message'] === 'incomplete_profile') {
        this.isIncompletePrompt = true;
      }
    });
    this.loadProfile();
  }

  loadProfile(): void {
    this.memberService.getProfile().subscribe({
      next: (profile: MemberProfileResponse) => {
        if (profile && profile.heightCm != null && profile.weightKg != null) {
          this.profileForm.patchValue({
            dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.toString() : '',
            gender: profile.gender || '',
            heightCm: profile.heightCm,
            weightKg: profile.weightKg,
            activityLevel: profile.activityLevel || '',
            fitnessGoal: profile.fitnessGoal || '',
            dietaryPreference: profile.dietaryPreference || 'NON_VEGETARIAN',
            aiAssistantName: profile.aiAssistantName || 'Gym Buddy',
            medicalConditions: profile.medicalConditions || ''
          });
          this.authService.setProfileComplete(true);
        }
      },
      error: () => {}
    });
  }

  isFieldInvalid(field: string): boolean {
    const ctrl = this.profileForm.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  onSubmit(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.errorMessage = null;
    this.successMessage = null;
    this.isLoading = true;

    const { dateOfBirth, gender, heightCm, weightKg, activityLevel, fitnessGoal, dietaryPreference, aiAssistantName, medicalConditions } =
      this.profileForm.value;

    this.memberService
      .setupProfile({
        dateOfBirth,
        gender,
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
        activityLevel,
        fitnessGoal,
        dietaryPreference,
        aiAssistantName: aiAssistantName ? aiAssistantName.trim() : undefined,
        medicalConditions: medicalConditions || undefined
      })
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          this.successMessage = res.message || 'Profile updated successfully!';
          this.isIncompletePrompt = false;
          this.authService.setProfileComplete(true);
        },
        error: (err) => {
          this.isLoading = false;
          this.errorMessage = err.error?.message || 'Failed to update profile. Please verify your inputs.';
        }
      });
  }
}
