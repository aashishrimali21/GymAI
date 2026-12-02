import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MemberProfileComponent } from './member-profile.component';
import { MemberService } from '../../../core/services/member.service';
import { AuthService } from '../../../core/services/auth.service';

describe('MemberProfileComponent', () => {
  let component: MemberProfileComponent;
  let fixture: ComponentFixture<MemberProfileComponent>;
  let memberServiceSpy: jasmine.SpyObj<MemberService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    memberServiceSpy = jasmine.createSpyObj('MemberService', ['getProfile', 'setupProfile']);
    authServiceSpy = jasmine.createSpyObj('AuthService', ['setProfileComplete']);

    memberServiceSpy.getProfile.and.returnValue(of({}));

    const activatedRouteMock = {
      queryParams: of({}),
      snapshot: { queryParams: {} }
    };

    await TestBed.configureTestingModule({
      imports: [MemberProfileComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: activatedRouteMock },
        { provide: MemberService, useValue: memberServiceSpy },
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MemberProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create profile component with empty/invalid form initially', () => {
    expect(component).toBeTruthy();
    expect(component.profileForm.valid).toBeFalse();
  });

  it('should validate height and weight ranges', () => {
    const heightCtrl = component.profileForm.get('heightCm');
    const weightCtrl = component.profileForm.get('weightKg');

    heightCtrl?.setValue(50); // below min 100
    expect(heightCtrl?.valid).toBeFalse();

    heightCtrl?.setValue(175);
    expect(heightCtrl?.valid).toBeTrue();

    weightCtrl?.setValue(20); // below min 30
    expect(weightCtrl?.valid).toBeFalse();

    weightCtrl?.setValue(70);
    expect(weightCtrl?.valid).toBeTrue();
  });

  it('should load existing profile data and patch form', () => {
    memberServiceSpy.getProfile.and.returnValue(
      of({
        dateOfBirth: '1996-08-20',
        gender: 'MALE',
        heightCm: 180,
        weightKg: 78,
        activityLevel: 'ACTIVE',
        fitnessGoal: 'MUSCLE_GAIN',
        medicalConditions: 'None'
      })
    );

    component.loadProfile();

    expect(component.profileForm.value.heightCm).toBe(180);
    expect(component.profileForm.value.weightKg).toBe(78);
    expect(component.profileForm.value.fitnessGoal).toBe('MUSCLE_GAIN');
    expect(authServiceSpy.setProfileComplete).toHaveBeenCalledWith(true);
  });

  it('should submit profile and update AuthService state on success', () => {
    memberServiceSpy.setupProfile.and.returnValue(
      of({ success: true, message: 'Profile saved successfully' })
    );

    component.profileForm.patchValue({
      dateOfBirth: '1998-01-01',
      gender: 'FEMALE',
      heightCm: 165,
      weightKg: 58,
      activityLevel: 'LIGHT',
      fitnessGoal: 'MAINTENANCE',
      medicalConditions: 'None'
    });

    component.onSubmit();

    expect(memberServiceSpy.setupProfile).toHaveBeenCalledWith({
      dateOfBirth: '1998-01-01',
      gender: 'FEMALE',
      heightCm: 165,
      weightKg: 58,
      activityLevel: 'LIGHT',
      fitnessGoal: 'MAINTENANCE',
      dietaryPreference: 'NON_VEGETARIAN',
      aiAssistantName: 'Gym Buddy',
      medicalConditions: 'None'
    });
    expect(authServiceSpy.setProfileComplete).toHaveBeenCalledWith(true);
    expect(component.successMessage).toBe('Profile saved successfully');
  });

  it('should display error message on failure', () => {
    memberServiceSpy.setupProfile.and.returnValue(
      throwError(() => ({ error: { message: 'Invalid data' } }))
    );

    component.profileForm.patchValue({
      dateOfBirth: '1998-01-01',
      gender: 'FEMALE',
      heightCm: 165,
      weightKg: 58,
      activityLevel: 'LIGHT',
      fitnessGoal: 'MAINTENANCE',
      medicalConditions: ''
    });

    component.onSubmit();

    expect(component.errorMessage).toBe('Invalid data');
  });
});
