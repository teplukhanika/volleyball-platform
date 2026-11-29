import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';

initLayout();

// Якщо адміністратор уже має дійсну сесію — одразу переводимо в /admin
apiRequest('/admin/me')
  .then(() => {
    window.location.replace('/admin');
  })
  .catch(() => {});

const form = document.getElementById('login-form');
const errorBox = document.getElementById('login-error');

if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (errorBox) {
      errorBox.hidden = true;
      errorBox.textContent = '';
    }

    const email = document.getElementById('email')?.value.trim() || '';
    const password = document.getElementById('password')?.value || '';

    try {
      await apiRequest('/admin/login', {
        method: 'POST',
        body: { email, password }
      });
      window.location.href = '/admin';
    } catch (err) {
      if (errorBox) {
        errorBox.textContent = err.message;
        errorBox.hidden = false;
      }
    }
  });
}
