# Metadata Service

Веб-приложение каталога документов: загрузка файлов, общий доступ по ссылке и чат по каждому документу.

Курсовая работа (БГУИР), ветка `course`.

## Возможности

- Регистрация и вход (JWT), роли **пользователь** и **администратор**
- Каталог документов: создать, изменить, удалить, фильтр по типу
- Файлы PDF / DOCX / изображения, до 10 МБ; скачивание и замена
- Ссылка «Поделиться»: получатель видит файл и тот же чат, может редактировать
- Чат в реальном времени (Socket.IO), история в MongoDB
- Изоляция данных: свои файлы; админ видит все
- Адаптивная вёрстка под телефон

## Стек

| Слой | Технологии |
|---|---|
| Клиент | React, Vite |
| API | Node.js, Express |
| PostgreSQL | пользователи, документы, доступы (Sequelize) |
| MongoDB Atlas | сообщения чата (Mongoose) |
| Файлы | локальная папка `uploads/` или S3 / R2 |
| Деплой | Docker Compose, Render + Neon |

## Демо-аккаунты

После `db:seed:all`:

| Email | Пароль | Роль |
|---|---|---|
| `admin@metadata.local` | `admin123` | администратор |
| `user@metadata.local` | `user123` | пользователь |
| `user2@metadata.local` | `user123` | пользователь (для проверки шаринга) |

JWT действует 1 час.

## Запуск локально

Нужны **Node.js 22**, PostgreSQL и строка MongoDB Atlas.

```bash
cp .env.example .env
cp client/.env.example client/.env
```

В корневом `.env` укажите `DATABASE_URL`, `JWT_SECRET` и `MONGO_URI`.  
В `client/.env` оставьте `VITE_API_URL=http://localhost:3000/api`.

```bash
npm install
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev
```

Клиент:

```bash
cd client
npm install
npm run dev
```

- API: [http://localhost:3000](http://localhost:3000)
- UI: [http://localhost:5173](http://localhost:5173)
- Проверка: [http://localhost:3000/health](http://localhost:3000/health)

Через Docker (UI на порту 80):

```bash
docker compose up --build
```

## Как устроен доступ

- Автор и администратор управляют документом и ссылкой доступа
- Кто открыл ссылку `/share/<токен>` под своим аккаунтом — видит файл в каталоге и может его менять
- Автор может отозвать доступ у человека или сменить ссылку

## API (кратко)

Авторизация: заголовок `Authorization: Bearer <token>`.

| Метод | Путь | Кто |
|---|---|---|
| `POST` | `/auth/register` | без токена |
| `POST` | `/auth/login` | без токена |
| `GET` / `PATCH` | `/profile` | пользователь |
| `GET` | `/api/users` | администратор |
| `GET/POST/PUT/DELETE` | `/api/documents` | пользователь |
| `GET` | `/api/documents/:id/file` | у кого есть доступ |
| `POST` | `/api/share/:token` | принять ссылку |
| `GET` | `/health` | без токена |

Подробные примеры — в `test.http`.

## Переменные окружения

См. `.env.example`. Для продакшена важны:

- `DATABASE_URL` — PostgreSQL (Neon: добавьте `?sslmode=require`)
- `MONGO_URI` — Atlas, в пути база `metadata_service`
- `JWT_SECRET`
- `CLIENT_ORIGINS` и `CLIENT_PUBLIC_URL` — адрес фронта (CORS и ссылки шаринга)
- `STORAGE_DRIVER` — `local` или `s3`

Файл `.env` в репозиторий не входит.
