const express = require('express');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const { validateRegistration } = require('./public/rules');

const app = express();
const PORT = 3000;

// 1. Защитные HTTP-заголовки (Приложение В, п. 4)
app.use(helmet());

// 2. Ограничение размера тела запроса до 10 КБ (Приложение В, п. 4)
app.use(express.json({ limit: '10kb' }));

// Обработка ошибок парсинга JSON: превышение 10 КБ (413) и битый JSON (400)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      ok: false,
      errors: { _global: 'Размер тела запроса превышает лимит 10 КБ' }
    });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      ok: false,
      errors: { _global: 'Некорректный JSON' }
    });
  }
  next();
});

// Раздача статических файлов из папки public
app.use(express.static(path.join(__dirname, 'public')));

// 3. Ограничение частоты попыток регистрации (Приложение В, п. 5)
const registerLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 минута
  max: 5, // не более 5 запросов с одного IP в минуту
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      ok: false,
      errors: { _global: 'Слишком много попыток регистрации. Повторите через 1 минуту.' }
    });
  }
});

// Хранилище пользователей в памяти (ключ — нормализованный email)
const users = new Map();

// Маршрут регистрации POST /api/register
app.post('/api/register', registerLimiter, async (req, res) => {
  try {
    // Валидация и нормализация по единому модулю rules.js
    const { isValid, errors, normalized } = validateRegistration(req.body);

    if (!isValid) {
      return res.status(400).json({
        ok: false,
        errors
      });
    }

    // Проверка уникальности email -> 409 Conflict (Приложение В, п. 2)
    if (users.has(normalized.email)) {
      return res.status(409).json({
        ok: false,
        errors: { email: 'Пользователь с таким email уже зарегистрирован' }
      });
    }

    // Хеширование пароля перед сохранением (Приложение В, п. 3)
    const passwordHash = await bcrypt.hash(normalized.password, 10);

    const userRecord = {
      id: users.size + 1,
      name: normalized.name,
      email: normalized.email,
      age: normalized.age,
      phone: normalized.phone,
      passwordHash,
      createdAt: new Date().toISOString()
    };

    users.set(normalized.email, userRecord);

    // Исключаем passwordHash из ответа (Приложение В, п. 3)
    const { passwordHash: _, ...publicUser } = userRecord;

    return res.status(201).json({
      ok: true,
      user: publicUser
    });
  } catch (err) {
    console.error('Ошибка регистрации:', err);
    return res.status(500).json({
      ok: false,
      errors: { _global: 'Внутренняя ошибка сервера' }
    });
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});
