const API_BASE = "http://localhost:8080/api/auth";

// Intercept Register Form submit
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        fullName: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value,
        role: "MEMBER"
    };

    try {
        const response = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        const data = await response.json();

        if (response.ok && data.success) {
            alert(data.message || "Awakening successful! Switch to the login tab to initialize your access.");
            location.reload();
        } else {
            // Surface the backend's actual message (validation errors, duplicate email, etc.)
            // instead of a generic string, so the real problem is visible.
            alert(extractErrorMessage(data));
        }
    } catch (err) {
        alert("Cannot connect to the backend server at " + API_BASE + ". Is it running on port 8080?");
    }
});

// Pulls a human-readable message out of either the ApiResponse shape
// ({ success, message }) or the GlobalExceptionHandler ErrorResponse shape
// ({ message, fieldErrors }).
function extractErrorMessage(data) {
    if (!data) return "Unknown error.";
    if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
        return Object.values(data.fieldErrors).join("\n");
    }
    return data.message || "Request failed.";
}

// Intercept Login Form submit
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPassword').value
    };

    try {
        const response = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('accessToken', data.accessToken);
            localStorage.setItem('userName', data.fullName);
            localStorage.setItem('userRole', data.role);
            localStorage.setItem('userId', data.userId);
            window.location.href = "dashboard.html";
        } else {
            // Show the real backend message (e.g. "Invalid email or password")
            // instead of a generic placeholder.
            alert(extractErrorMessage(data));
        }
    } catch (err) {
        alert("Cannot connect to the backend server at " + API_BASE + ". Is it running on port 8080?");
    }
});