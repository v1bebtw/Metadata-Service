require('dotenv').config();

if (process.env.DATABASE_URL && !/[?&]sslmode=/.test(process.env.DATABASE_URL)) {
  const sep = process.env.DATABASE_URL.includes('?') ? '&' : '?';
  process.env.DATABASE_URL += `${sep}sslmode=require`;
}

const http = require('http');
const express = require('express');
const cors = require('cors');
const { sequelize, User } = require('./models');
const { connectMongo } = require('./mongo/connect');
const { attachSockets } = require('./sockets');
const { router: authRoutes } = require('./routes/auth');
const mongoDocumentRoutes = require('./routes/mongoDocuments');
const catalogRoutes = require('./routes/catalog');
const shareRoutes = require('./routes/share');
const profileRoutes = require('./routes/profile');
const { authenticate } = require('./middleware/auth');
const { isAdmin } = require('./middleware/isAdmin');
const { MAX_FILE_BYTES } = require('./lib/fileMeta');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

function clientOrigins() {
  const extra = String(process.env.CLIENT_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost',
    'http://127.0.0.1',
    'http://localhost:80',
    'http://127.0.0.1:80',
    ...extra
  ];
}

app.use(cors({
  origin: clientOrigins()
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/auth', authRoutes);
app.use('/api/documents', catalogRoutes);
app.use('/api/share', shareRoutes);
app.use('/profile', profileRoutes);
app.use('/api/profile', profileRoutes);

app.get('/api/users', authenticate, isAdmin, async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'email', 'role', 'createdAt'],
      order: [['id', 'ASC']]
    });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/mongo/documents', mongoDocumentRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

app.get('/test-500', (req, res, next) => {
  next(new Error('Тестовая внутренняя ошибка сервера'));
});

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Маршрут не найден' });
});

app.use((err, req, res, next) => {
  if (err && err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: `Файл слишком большой. Максимум ${MAX_FILE_BYTES} байт (10 МБ)`
      });
    }
    return res.status(400).json({ success: false, error: err.message });
  }
  if (err && err.status) {
    return res.status(err.status).json({ success: false, error: err.message });
  }
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Внутренняя ошибка сервера' });
});

async function start() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('Не задана переменная JWT_SECRET в .env');
    }

    await sequelize.authenticate();
    console.log('Подключение к PostgreSQL установлено');

    await connectMongo();

    attachSockets(server);

    server.listen(PORT, () => {
      console.log(`Сервер запущен: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Не удалось запустить сервер:', err.message);
    process.exit(1);
  }
}

start();
