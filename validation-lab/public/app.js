document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('registerForm');
  const responseBox = document.getElementById('serverResponse');
  const bigPayloadBtn = document.getElementById('bigPayloadBtn');

  const fields = ['name', 'email', 'password', 'age', 'phone'];
  const { validateField, validateRegistration } = window.ValidationRules;

  function checkSingleField(fieldName) {
    const input = document.getElementById(fieldName);
    const errorEl = document.getElementById(`${fieldName}Error`);
    const { error } = validateField(fieldName, input.value);

    errorEl.textContent = error;
    input.classList.toggle('invalid', Boolean(error));
    input.classList.toggle('valid', !error);

    return !error;
  }

  // Проверка при потере фокуса (blur) и исправлении ошибки (input)
  fields.forEach((fieldName) => {
    const input = document.getElementById(fieldName);
    input.addEventListener('blur', () => checkSingleField(fieldName));
    input.addEventListener('input', () => {
      if (input.classList.contains('invalid')) {
        checkSingleField(fieldName);
      }
    });
  });

  // Отправка формы
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    responseBox.classList.add('hidden');

    const rawPayload = {
      name: document.getElementById('name').value,
      email: document.getElementById('email').value,
      password: document.getElementById('password').value,
      age: document.getElementById('age').value,
      phone: document.getElementById('phone').value
    };

    // Валидация по единым правилам rules.js
    const { isValid, errors, normalized } = validateRegistration(rawPayload);

    fields.forEach((fieldName) => {
      const input = document.getElementById(fieldName);
      const errorEl = document.getElementById(`${fieldName}Error`);
      const msg = errors[fieldName] || '';
      errorEl.textContent = msg;
      input.classList.toggle('invalid', Boolean(msg));
      input.classList.toggle('valid', !msg);
    });

    if (!isValid) return;

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalized)
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          Object.entries(data.errors).forEach(([field, msg]) => {
            const errorEl = document.getElementById(`${field}Error`);
            const inputEl = document.getElementById(field);
            if (errorEl) errorEl.textContent = msg;
            if (inputEl) {
              inputEl.classList.remove('valid');
              inputEl.classList.add('invalid');
            }
          });
        }
        responseBox.className = 'response-box error';
        responseBox.textContent = `HTTP ${res.status}:\n${JSON.stringify(data, null, 2)}`;
        return;
      }

      responseBox.className = 'response-box success';
      responseBox.textContent = `HTTP ${res.status} (Успех, пароль захеширован и скрыт):\n${JSON.stringify(data, null, 2)}`;
      form.reset();
      fields.forEach((f) => document.getElementById(f).classList.remove('valid', 'invalid'));
    } catch (err) {
      responseBox.className = 'response-box error';
      responseBox.textContent = 'Ошибка соединения с сервером';
    }
  });

  // Демонстрация лимита 10 КБ (Приложение В, п. 4)
  bigPayloadBtn.addEventListener('click', async () => {
    responseBox.classList.add('hidden');
    const oversizedPayload = {
      name: 'А'.repeat(15 * 1024), // ~30 КБ в UTF-8
      email: 'ivan@example.ru',
      password: 'Password1',
      age: 25,
      phone: '+79991234567'
    };

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(oversizedPayload)
      });
      const data = await res.json();
      responseBox.className = 'response-box error';
      responseBox.textContent = `HTTP ${res.status} (Лимит тела запроса):\n${JSON.stringify(data, null, 2)}`;
    } catch (err) {
      responseBox.className = 'response-box error';
      responseBox.textContent = 'Сервер оборвал соединение из-за превышения размера запроса';
    }
  });
});
