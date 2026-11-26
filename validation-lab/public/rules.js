(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ValidationRules = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const NAME_REGEX = /^[А-Яа-яЁёA-Za-z][А-Яа-яЁёA-Za-z\s-]*$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
  const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
  const PHONE_REGEX = /^\+7\d{10}$/;

  function validateField(field, rawValue) {
    switch (field) {
      case 'name': {
        const val = typeof rawValue === 'string' ? rawValue.trim() : '';
        if (!val) return { error: 'Введите имя', value: val };
        if (val.length < 2 || val.length > 50) {
          return { error: 'Имя должно содержать от 2 до 50 символов', value: val };
        }
        if (!NAME_REGEX.test(val)) {
          return { error: 'Только буквы, пробел и дефис; должно начинаться с буквы', value: val };
        }
        return { error: '', value: val };
      }

      case 'email': {
        const val = typeof rawValue === 'string' ? rawValue.trim().toLowerCase() : '';
        if (!val) return { error: 'Введите email', value: val };
        if (val.length > 254 || !EMAIL_REGEX.test(val)) {
          return { error: 'Введите корректный email (например, ivan@example.ru)', value: val };
        }
        return { error: '', value: val };
      }

      case 'password': {
        const val = typeof rawValue === 'string' ? rawValue : '';
        if (!val) return { error: 'Введите пароль', value: val };
        if (val.length < 8 || val.length > 72) {
          return { error: 'Пароль должен содержать от 8 до 72 символов', value: val };
        }
        if (!PASSWORD_REGEX.test(val)) {
          return { error: 'Нужна минимум 1 заглавная, 1 строчная латинская буква и 1 цифра', value: val };
        }
        return { error: '', value: val };
      }

      case 'age': {
        if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
          return { error: 'Введите возраст', value: null };
        }
        const num = Number(rawValue);
        if (!Number.isInteger(num) || num < 18 || num > 120) {
          return { error: 'Возраст должен быть целым числом от 18 до 120', value: null };
        }
        return { error: '', value: num };
      }

      case 'phone': {
        const raw = typeof rawValue === 'string' ? rawValue.trim() : '';
        if (!raw) return { error: 'Введите номер телефона', value: '' };
        const normalized = raw.replace(/[\s\-()]/g, '');
        if (!PHONE_REGEX.test(normalized)) {
          return { error: 'Формат: +7 и 10 цифр (например, +7 999 123-45-67)', value: normalized };
        }
        return { error: '', value: normalized };
      }

      default:
        return { error: '', value: rawValue };
    }
  }

  function validateRegistration(data) {
    const input = typeof data === 'object' && data !== null ? data : {};
    const fields = ['name', 'email', 'password', 'age', 'phone'];
    const errors = {};
    const normalized = {};

    fields.forEach((field) => {
      const res = validateField(field, input[field]);
      if (res.error) {
        errors[field] = res.error;
      }
      normalized[field] = res.value;
    });

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      normalized
    };
  }

  return {
    validateField,
    validateRegistration
  };
}));
