/**
 * THE HUNTER SYSTEM - App Data Engine Flow
 * Manages async component injection, API communications, and research charting visualization dashboard loops.
 */

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Session verification protection gate
    const token = localStorage.getItem('accessToken');
    if (!token) {
        window.location.href = "index.html";
        return;
    }
    
    // 2. Map username title text elements safely 
    const userName = localStorage.getItem('userName') || "HUNTER";
    document.getElementById('welcomeUser').innerText = `SYS_LINK_CONNECT // ACTIVE_USER: ${userName.toUpperCase()}`;
    
    // 3. Ingest standalone sub-components asynchronously
    await injectComponents();
    
    // 4. Fetch and render real user profile data
    await fetchUserProfile(token);
    
    // 5. Fire localized tracking layouts
    loadResearchChart();
});

async function fetchUserProfile(token) {
    try {
        const response = await fetch("http://localhost:8080/api/member/profile", {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (response.ok) {
            const data = await response.json();
            if (data) {
                const goalEl = document.getElementById('userGoal');
                if (goalEl) goalEl.innerText = data.fitnessGoal ? `${data.fitnessGoal}` : "INCOMPLETE (Please setup profile)";
                const heightEl = document.getElementById('userHeight');
                if (heightEl) heightEl.innerText = data.heightCm ? `${data.heightCm} cm` : "Not set";
                const weightEl = document.getElementById('userWeight');
                if (weightEl) weightEl.innerText = data.weightKg ? `${data.weightKg} kg` : "Not set";
            }
        }
    } catch (err) {
        console.warn("Could not load member profile details:", err);
    }
}

/**
 * Signs user out and flushes temporary browser tokens
 */
function logout() {
    localStorage.clear();
    window.location.href = "index.html";
}

/**
 * Asynchronously pulls separate component partial files into active placeholder nodes
 */
async function injectComponents() {
    try {
        const profileRes = await fetch('components/profile.html');
        const workoutRes = await fetch('components/workout.html');
        const dietRes = await fetch('components/diet.html');

        if (profileRes.ok) document.getElementById('profile-component-placeholder').innerHTML = await profileRes.text();
        if (workoutRes.ok) document.getElementById('workout-component-placeholder').innerHTML = await workoutRes.text();
        if (dietRes.ok) document.getElementById('diet-component-placeholder').innerHTML = await dietRes.text();
    } catch(err) {
        console.error("Critical Failure: Unable to map modular content layout templates.", err);
    }
}

/**
 * Fires request over to Spring Boot gateway to process recommendation predictions via AI models
 */
async function generateDirectives() {
    const token = localStorage.getItem('accessToken');
    const selectedAlgo = document.getElementById('algoSelect').value;
    
    const workoutContainer = document.getElementById('workoutContainer');
    const dietContainer = document.getElementById('dietContainer');

    // Display loader visual effects inside container boxes
    workoutContainer.innerHTML = `<span class="text-info font-mono animate-pulse">[SYSTEM]: FETCHING TARGETED QUEST ARRAYS VIA FASTAPI CORE PIPELINE...</span>`;
    dietContainer.innerHTML = `<span class="text-info font-mono animate-pulse">[SYSTEM]: COMPUTING MACRONUTRIENT BALANCE VECTORS...</span>`;

    try {
        // --- WORKOUT DIRECTIVE TARGET EXECUTION ---
        const workoutResponse = await fetch("http://localhost:8080/api/member/ai/workout-plan", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ algorithm: selectedAlgo })
        });

        // --- DIET DIRECTIVE TARGET EXECUTION ---
        const dietResponse = await fetch("http://localhost:8080/api/member/ai/diet-plan", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ algorithm: selectedAlgo })
        });

        // Parse and render Workout Array
        if (workoutResponse.ok) {
            const workoutData = await workoutResponse.json();
            let workoutHtml = `<h5 class="text-warning font-mono mb-3">Quest Objectives Mapped via ${selectedAlgo}</h5><div class="table-responsive"><table class="table table-dark table-borderless font-mono small"><thead><tr><th class="text-secondary">DAY</th><th class="text-secondary">OBJECTIVE EXERCISE</th><th class="text-secondary text-center">VOLUME</th></tr></thead><tbody>`;
            workoutData.exercises.forEach(ex => {
                workoutHtml += `<tr class="border-bottom border-dark">
                    <td class="text-info fw-bold">${ex.dayOfWeek}</td>
                    <td>${ex.exerciseName}</td>
                    <td class="text-center text-success">${ex.sets ? ex.sets + ' Sets x ' + ex.reps + ' Reps' : ex.durationMinutes + ' Mins'}</td>
                </tr>`;
            });
            workoutHtml += `</tbody></table></div>`;
            workoutContainer.innerHTML = workoutHtml;
        } else {
            workoutContainer.innerHTML = `<div class="text-danger font-mono">[ERROR_422]: Please check database user table row mappings. Biometric profile must be built.</div>`;
        }

        // Parse and render Diet Array
        if (dietResponse.ok) {
            const dietData = await dietResponse.json();
            let dietHtml = `<h5 class="text-uppercase font-mono mb-3" style="color:var(--neon-pink)">Caloric Boundary Allocations</h5><div class="row text-center mb-3"><div class="col-6 border-end border-dark"><small class="text-secondary block">DAILY_ENERGY</small><h4 class="text-white m-0 font-mono">${dietData.totalCalories || 2400} Kcal</h4></div><div class="col-6"><small class="text-secondary block">PROTEIN_CAP</small><h4 class="text-success m-0 font-mono">${dietData.totalProteinG || 165} Grams</h4></div></div><ul class="list-group bg-transparent">`;
            dietData.meals.forEach(m => {
                dietHtml += `<li class="list-group-item bg-transparent text-white border-dark small font-mono d-flex justify-content-between">
                    <span><strong class="text-warning">${m.mealType}</strong>: ${m.foodItem}</span>
                </li>`;
            });
            dietHtml += `</ul>`;
            dietContainer.innerHTML = dietHtml;
        } else {
            dietContainer.innerHTML = `<div class="text-danger font-mono">[ERROR_422]: Fuel calculation payload mismatch.</div>`;
        }

    } catch (err) {
        console.error(err);
        workoutContainer.innerHTML = `<div class="text-danger font-mono">[CONNECTION_FAIL]: Bridge port connection to 8080 lost. Check if servers are running.</div>`;
        dietContainer.innerHTML = `<div class="text-danger font-mono">[CONNECTION_FAIL]: Pipeline failure.</div>`;
    }
}

/**
 * Initializes and binds ChartJS graph arrays on dashboard canvas
 */
function loadResearchChart() {
    const ctx = document.getElementById('researchChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Rule-Based (Baseline)', 'Decision Tree Model', 'Random Forest Model'],
            datasets: [{
                label: 'Scientific Model Accuracy Rating Matrix (%)',
                data: [92.80, 89.65, 90.62],
                backgroundColor: [
                    'rgba(107, 124, 150, 0.3)',
                    'rgba(255, 0, 123, 0.3)',
                    'rgba(0, 243, 255, 0.3)'
                ],
                borderColor: [
                    '#6b7c96',
                    '#ff007b',
                    '#00f3ff'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#ffffff', font: { family: 'Share Tech Mono' } } }
            },
            scales: {
                y: {
                    min: 0,
                    max: 100,
                    grid: { color: '#111726' },
                    ticks: { color: '#6b7c96', font: { family: 'Share Tech Mono' } }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#ffffff', font: { family: 'Share Tech Mono' } }
                }
            }
        }
    });
}