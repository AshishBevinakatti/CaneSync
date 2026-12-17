const loginForm = document.getElementById('login-form');
const loginInput = document.getElementById('login-input');
const passwordInput = document.getElementById('password-input');
const submitBtn = document.getElementById('login-submit-btn');
const alertBox = document.getElementById('login-alert');

function showError(message) {
  alertBox.className = 'status-banner status-error';
  alertBox.textContent = message;
}

function clearError() {
  alertBox.className = 'status-banner hidden';
  alertBox.textContent = '';
}

async function redirectIfAuthenticated() {
  try {
    const response = await fetch('/api/v1/auth/me');
    if (!response.ok) {
      return;
    }
    const body = await response.json();
    if (body.success && body.data && body.data.user && body.data.user.dashboardPath) {
      window.location.replace(body.data.user.dashboardPath);
    }
  } catch (_error) {
    // Stay on login page if session check fails
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();
  submitBtn.disabled = true;

  try {
    const response = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        login: loginInput.value,
        password: passwordInput.value,
      }),
    });

    const body = await response.json();
    if (!response.ok || !body.success) {
      showError(body.message || 'Sign-in failed');
      return;
    }

    const destination = body.data && body.data.user ? body.data.user.dashboardPath : '/';
    window.location.href = destination;
  } catch (_error) {
    showError('Unable to reach server. Please try again.');
  } finally {
    submitBtn.disabled = false;
  }
});

document.addEventListener('DOMContentLoaded', redirectIfAuthenticated);