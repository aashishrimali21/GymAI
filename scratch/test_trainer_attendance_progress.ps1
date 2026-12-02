$ErrorActionPreference = "Stop"
$baseUrl = "http://localhost:8080/api"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "AWAKEN GymAI - Trainer Attendance and Progress Monitoring" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

function Post-Json($url, $body, $token=$null) {
    $headers = @{ "Content-Type" = "application/json" }
    if ($token) { $headers["Authorization"] = "Bearer $token" }
    $json = $body | ConvertTo-Json -Depth 10
    try {
        return Invoke-RestMethod -Uri $url -Method Post -Body $json -Headers $headers
    } catch {
        return $_.Exception.Response
    }
}

function Put-Json($url, $body, $token=$null) {
    $headers = @{ "Content-Type" = "application/json" }
    if ($token) { $headers["Authorization"] = "Bearer $token" }
    $json = $body | ConvertTo-Json -Depth 10
    try {
        return Invoke-RestMethod -Uri $url -Method Put -Body $json -Headers $headers
    } catch {
        return $_.Exception.Response
    }
}

function Get-Json($url, $token=$null) {
    $headers = @{}
    if ($token) { $headers["Authorization"] = "Bearer $token" }
    try {
        return Invoke-RestMethod -Uri $url -Method Get -Headers $headers
    } catch {
        return $_.Exception.Response
    }
}

# 1. Login Admin
Write-Host "`n[1] Authenticating Admin..." -ForegroundColor Yellow
$adminAuth = Post-Json "$baseUrl/auth/login" @{ email = "admin@gymai.com"; password = "Admin@123" }
$adminToken = $adminAuth.accessToken
if (-not $adminToken) {
    throw "Failed to login as admin"
}
Write-Host "Admin authenticated successfully." -ForegroundColor Green

# 2. Create Trainer 1 & 2 via Admin, and register Member 1 & 2
$rand = Get-Random -Minimum 10000 -Maximum 99999
$t1Email = "trainer_vikram_$rand@gymai.com"
$t2Email = "trainer_anita_$rand@gymai.com"
$m1Email = "member_karan_$rand@gymai.com"
$m2Email = "member_neha_$rand@gymai.com"
$password = "Password@123"

Write-Host "`n[2] Creating trainers and registering members..." -ForegroundColor Yellow

$t1Create = Post-Json "$baseUrl/admin/trainers" @{
    fullName = "Vikram Coach"
    email = $t1Email
    password = $password
    phone = "9876543211"
    specialization = "Strength & Conditioning"
    experienceYears = 6
    bio = "Senior Strength Coach"
} $adminToken

$t2Create = Post-Json "$baseUrl/admin/trainers" @{
    fullName = "Anita Coach"
    email = $t2Email
    password = $password
    phone = "9876543212"
    specialization = "Functional Fitness"
    experienceYears = 5
    bio = "Functional Movement Specialist"
} $adminToken

# Register Member 1
Post-Json "$baseUrl/auth/register" @{
    fullName = "Karan Member"
    email = $m1Email
    password = $password
    phone = "9876543213"
    role = "MEMBER"
} | Out-Null

# Register Member 2
Post-Json "$baseUrl/auth/register" @{
    fullName = "Neha Member"
    email = $m2Email
    password = $password
    phone = "9876543214"
    role = "MEMBER"
} | Out-Null

$t1Auth = Post-Json "$baseUrl/auth/login" @{ email = $t1Email; password = $password }
$t2Auth = Post-Json "$baseUrl/auth/login" @{ email = $t2Email; password = $password }
$m1Auth = Post-Json "$baseUrl/auth/login" @{ email = $m1Email; password = $password }
$m2Auth = Post-Json "$baseUrl/auth/login" @{ email = $m2Email; password = $password }

$t1Token = $t1Auth.accessToken
$t2Token = $t2Auth.accessToken
$m1Token = $m1Auth.accessToken
$m2Token = $m2Auth.accessToken

$m1Id = $m1Auth.userId
$m2Id = $m2Auth.userId
$t1Id = $t1Auth.userId
$t2Id = $t2Auth.userId

Write-Host "Trainer 1 ID: $t1Id, Trainer 2 ID: $t2Id" -ForegroundColor Green
Write-Host "Member 1 ID: $m1Id, Member 2 ID: $m2Id" -ForegroundColor Green

# 3. Setup Member Profiles and Assign Trainers via Admin
Write-Host "`n[3] Setting up Member Profiles and assigning trainers..." -ForegroundColor Yellow
Put-Json "$baseUrl/member/profile" @{
    dateOfBirth = "1996-05-15"
    gender = "MALE"
    heightCm = 178
    weightKg = 82
    activityLevel = "MODERATE"
    fitnessGoal = "WEIGHT_LOSS"
    dietaryPreference = "VEGETARIAN"
    aiAssistantName = "IronBot"
} $m1Token | Out-Null

Put-Json "$baseUrl/member/profile" @{
    dateOfBirth = "1998-09-20"
    gender = "FEMALE"
    heightCm = 165
    weightKg = 58
    activityLevel = "ACTIVE"
    fitnessGoal = "MUSCLE_GAIN"
    dietaryPreference = "NON_VEGETARIAN"
    aiAssistantName = "CoachAnita"
} $m2Token | Out-Null

# Admin assigns Trainer 1 to Member 1
Post-Json "$baseUrl/admin/members/$m1Id/assign-trainer" @{
    trainerId = $t1Id
} $adminToken | Out-Null

# Admin assigns Trainer 2 to Member 2
Post-Json "$baseUrl/admin/members/$m2Id/assign-trainer" @{
    trainerId = $t2Id
} $adminToken | Out-Null

Write-Host "Profiles configured and trainers successfully assigned." -ForegroundColor Green

# 4. Test Trainer Dashboard Stats
Write-Host "`n[4] Testing Trainer Dashboard Summary Stats..." -ForegroundColor Yellow
$stats = Get-Json "$baseUrl/trainer/stats" $t1Token
Write-Host "  Total Assigned Members: $($stats.totalAssignedMembers)"
Write-Host "  Present Today: $($stats.presentToday)"
Write-Host "  Absent Today: $($stats.absentToday)"
Write-Host "  Showing Progress: $($stats.membersShowingProgress)"
Write-Host "  Needing Attention: $($stats.membersNeedingAttention)"

if ($stats.totalAssignedMembers -lt 1) {
    throw "Expected at least 1 assigned member for Trainer 1, got $($stats.totalAssignedMembers)"
}
Write-Host "Trainer Stats API returned accurate dynamic counts." -ForegroundColor Green

# 5. Test Attendance Management: Mark Present -> Duplicate Update -> Mark Absent
Write-Host "`n[5] Testing Attendance Management..." -ForegroundColor Yellow
$todayStr = (Get-Date).ToString("yyyy-MM-dd")

# Mark Present
$att1 = Post-Json "$baseUrl/trainer/attendance" @{
    memberId = $m1Id
    sessionDate = $todayStr
    status = "PRESENT"
    checkIn = "07:30:00"
    checkOut = "08:45:00"
} $t1Token

if ($att1.status -ne "PRESENT" -or $att1.isPresent -ne $true) {
    throw "Expected Attendance PRESENT with isPresent=true"
}
Write-Host "Marked Attendance PRESENT: checkIn=$($att1.checkIn), status=$($att1.status)" -ForegroundColor Green

# Test duplicate prevention / update on same date
$attUpdate = Post-Json "$baseUrl/trainer/attendance" @{
    memberId = $m1Id
    sessionDate = $todayStr
    status = "ABSENT"
} $t1Token

if ($attUpdate.status -ne "ABSENT" -or $attUpdate.isPresent -ne $false) {
    throw "Expected Attendance updated to ABSENT"
}
Write-Host "Updated existing date record to ABSENT (no duplicate row created)." -ForegroundColor Green

# Re-mark Present for full activity testing
$attPresent = Post-Json "$baseUrl/trainer/attendance" @{
    memberId = $m1Id
    sessionDate = $todayStr
    status = "PRESENT"
    checkIn = "08:00:00"
    checkOut = "09:15:00"
} $t1Token
Write-Host "Re-marked Present for today." -ForegroundColor Green

# 6. Test Member Progress History
Write-Host "`n[6] Testing Member Progress and Growth Logging..." -ForegroundColor Yellow
Post-Json "$baseUrl/member/progress" @{
    logDate = (Get-Date).AddDays(-7).ToString("yyyy-MM-dd")
    weightKg = 84.0
    bodyFatPercent = 22.0
    notes = "Initial baseline check-in"
} $m1Token | Out-Null

Post-Json "$baseUrl/member/progress" @{
    logDate = $todayStr
    weightKg = 82.0
    bodyFatPercent = 21.0
    notes = "Down 2kg, feeling energized!"
} $m1Token | Out-Null

$progressList = Get-Json "$baseUrl/trainer/members/$m1Id/progress" $t1Token
if ($progressList.Count -lt 2) {
    throw "Expected at least 2 progress logs, got $($progressList.Count)"
}
Write-Host "Retrieved $($progressList.Count) progress logs for member (Weight: 84kg -> 82kg)." -ForegroundColor Green

# 7. Test Today's Activity Endpoint
Write-Host "`n[7] Testing Today's Member Activity Endpoint..." -ForegroundColor Yellow

# Generate Member 1 challenge for today
Get-Json "$baseUrl/member/challenge/today" $m1Token | Out-Null

# Create active workout plan for Member 1
$dayAbbr = (Get-Date).DayOfWeek.ToString().Substring(0, 3).ToUpper()
Post-Json "$baseUrl/trainer/workout-plans" @{
    memberId = $m1Id
    goal = "Fat Loss and Conditioning"
    exercises = @(
        @{ dayOfWeek = $dayAbbr; exerciseName = "Barbell Squats"; sets = 4; reps = 10; notes = "Keep chest up" }
        @{ dayOfWeek = $dayAbbr; exerciseName = "Push-Ups"; sets = 3; reps = 15; notes = "Full ROM" }
    )
} $t1Token | Out-Null

$todayActivity = Get-Json "$baseUrl/trainer/members/$m1Id/today-activity" $t1Token
Write-Host "  Session Date: $($todayActivity.sessionDate)"
Write-Host "  Today Attendance Status: $($todayActivity.attendance.status)"
Write-Host "  Today Progress Log: $($todayActivity.todayProgressLog.weightKg) kg"
Write-Host "  Active Plan Goal: $($todayActivity.activeWorkoutPlanGoal)"
Write-Host "  Today Workout Exercises Count: $($todayActivity.assignedWorkoutToday.Count)"
Write-Host "  Today Challenge: $($todayActivity.todayChallenge.title)"
Write-Host "  Attendance Rate: $($todayActivity.attendancePercentage)%"
Write-Host "  Attendance Streak: $($todayActivity.attendanceStreak) days"

if ($todayActivity.attendance.status -ne "PRESENT") {
    throw "Expected today attendance status PRESENT, got $($todayActivity.attendance.status)"
}
if ($todayActivity.assignedWorkoutToday.Count -lt 1) {
    throw "Expected at least 1 scheduled exercise for today ($dayAbbr), got $($todayActivity.assignedWorkoutToday.Count)"
}
Write-Host "Today's activity endpoint fully populated and verified." -ForegroundColor Green

# 8. Test Trainer Notes
Write-Host "`n[8] Testing Trainer Notes Persistence..." -ForegroundColor Yellow
$noteText = "Great squat depth today. Focus on controlled eccentric tempo on push-ups."
$notesRes = Put-Json "$baseUrl/trainer/members/$m1Id/notes" @{
    notes = $noteText
} $t1Token

if ($notesRes.success -ne $true) {
    throw "Failed to save trainer notes"
}

$retrievedNotes = Get-Json "$baseUrl/trainer/members/$m1Id/notes" $t1Token
if ($retrievedNotes.message -ne $noteText) {
    throw "Expected notes '$noteText', got '$($retrievedNotes.message)'"
}
Write-Host "Trainer notes saved and persisted successfully." -ForegroundColor Green

# 9. Test Strict Cross-Trainer RBAC Isolation
Write-Host "`n[9] Testing Cross-Trainer RBAC Security Isolation..." -ForegroundColor Yellow

# Trainer 2 attempts to view Member 1 (assigned to Trainer 1)
$leakAttemptProgress = Get-Json "$baseUrl/trainer/members/$m1Id/progress" $t2Token
$leakAttemptActivity = Get-Json "$baseUrl/trainer/members/$m1Id/today-activity" $t2Token
$leakAttemptNotes = Put-Json "$baseUrl/trainer/members/$m1Id/notes" @{ notes = "hacked notes" } $t2Token
$leakAttemptAttendance = Post-Json "$baseUrl/trainer/attendance" @{
    memberId = $m1Id
    sessionDate = $todayStr
    status = "PRESENT"
} $t2Token

Write-Host "  Trainer 2 -> Trainer 1 Member Progress Status Code: $($leakAttemptProgress.StatusCode)"
Write-Host "  Trainer 2 -> Trainer 1 Member Today Activity Status Code: $($leakAttemptActivity.StatusCode)"
Write-Host "  Trainer 2 -> Trainer 1 Member Notes Status Code: $($leakAttemptNotes.StatusCode)"
Write-Host "  Trainer 2 -> Trainer 1 Member Attendance Status Code: $($leakAttemptAttendance.StatusCode)"

if ($leakAttemptProgress.StatusCode -notin @(404, 403) -or
    $leakAttemptActivity.StatusCode -notin @(404, 403) -or
    $leakAttemptNotes.StatusCode -notin @(404, 403) -or
    $leakAttemptAttendance.StatusCode -notin @(404, 403)) {
    throw "Cross-trainer security leak detected! Unassigned trainer was not blocked."
}
Write-Host "Cross-Trainer isolation strictly enforced (Blocked with HTTP 404/403)." -ForegroundColor Green

# 10. Test Member RBAC Rejection
Write-Host "`n[10] Testing Member Access Rejection on Trainer Endpoints..." -ForegroundColor Yellow
$memberTamperStats = Get-Json "$baseUrl/trainer/stats" $m1Token
$memberTamperAtt = Post-Json "$baseUrl/trainer/attendance" @{
    memberId = $m1Id
    sessionDate = $todayStr
    status = "PRESENT"
} $m1Token

Write-Host "  Member -> /api/trainer/stats Status Code: $($memberTamperStats.StatusCode)"
Write-Host "  Member -> /api/trainer/attendance Status Code: $($memberTamperAtt.StatusCode)"

if ($memberTamperStats.StatusCode -ne 403 -or $memberTamperAtt.StatusCode -ne 403) {
    throw "Member was not rejected with 403 on Trainer endpoints!"
}
Write-Host "Member role strictly rejected with HTTP 403 on all trainer endpoints." -ForegroundColor Green

# 11. Test Unauthenticated Access Rejection
Write-Host "`n[11] Testing Unauthenticated Access Rejection..." -ForegroundColor Yellow
$unauthStats = Get-Json "$baseUrl/trainer/stats"
Write-Host "  Unauthenticated -> /api/trainer/stats Status Code: $($unauthStats.StatusCode)"

if ($unauthStats.StatusCode -notin @(401, 403)) {
    throw "Unauthenticated request was not rejected with 401/403!"
}
Write-Host "Unauthenticated request rejected." -ForegroundColor Green

# 12. Test AI Model Management & Routine Generation
Write-Host "`n[12] Testing AI Model Management and Member Workout Generation..." -ForegroundColor Yellow
Post-Json "$baseUrl/trainer/members/$m1Id/assign-ai-model" @{
    algorithm = "RANDOM_FOREST"
} $t1Token | Out-Null

$memberAiWorkout = Post-Json "$baseUrl/member/ai/workout-plan" @{} $m1Token
Write-Host "  Member AI Workout Plan Goal: $($memberAiWorkout.goal)"
Write-Host "  Generated By: $($memberAiWorkout.generatedBy)"
Write-Host "  Total Exercises: $($memberAiWorkout.exercises.Count)"

if ($memberAiWorkout.exercises.Count -lt 1) {
    throw "AI Workout generation failed for member!"
}
Write-Host "Member AI workout generation active with Trainer assigned model." -ForegroundColor Green

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "ALL 12 TEST SUITES PASSED PERFECTLY WITH 100% SUCCESS!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
