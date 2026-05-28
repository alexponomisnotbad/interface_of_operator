# Интерфейс оператора для системы детекции деталей

## Структура проекта

```
interface_of_operator/
├── backend/              # Node.js + Express сервер
│   ├── src/
│   │   └── index.js     # Основной файл сервера
│   ├── Dockerfile
│   ├── package.json
│   └── .env.example
├── frontend/            # React веб-приложение
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx      # Главный компонент
│   │   └── index.css
│   ├── Dockerfile
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
├── images/              # Хранилище изображений деталей
├── docker-compose.yml   # Docker orchestration
└── README.md
```

## Компоненты решения

### Backend (Node.js + Express)
- REST API для взаимодействия с frontend
- NATS подписка на сообщения о детектировании
- Хранение состояния последнего сообщения
- Статические файлы для изображений

**API Endpoints:**
- `GET /api/status` - Текущее состояние системы
- `POST /api/close-alarm` - Закрыть тревогу
- `POST /api/detail-correction` - Отправить уточнение детали
- `GET /api/details` - Список доступных деталей
- `GET /images/*` - Изображения деталей

### Frontend (React + Tailwind CSS)
- Интерфейс оператора с визуализацией статуса
- Мигание красным при NOT OK
- **🔊 Звуковая тревога** (пищащий звук 800 Hz при NOT OK)
- Выпадающий список для выбора детали
- Отображение картинок нужных деталей
- Кнопки управления (закрыть тревогу, отправить уточнение)

### NATS интеграция
- Слушание сообщений на топике `detail.detection`
- Формат сообщения:
  ```json
  {
    "status": "NOT OK" or "OK",
    "detected_detail": "chrome|black|black_chrome",
    "correct_detail": "chrome|black|black_chrome",
    "image_path": "chrome.jpg"
  }
  ```

## Установка и запуск

### С Docker Compose (рекомендуется)
```bash
docker-compose up --build
```

Приложение будет доступно:
- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- NATS: localhost:4222

### Без Docker (локальная разработка)

#### Backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Следующие шаги для доработки

1. **Тестирование NATS интеграции** - добавить скрипт для отправки тестовых сообщений
2. **Реальные изображения** - поместить ваши изображения в папку `images/` ✅ Готово
3. **Подключение сервера уточнений** - интегрировать реальный API сервера
4. **Звуковая тревога** ✅ Готово (пищащий звук 800 Hz при NOT OK)
5. **Расширенное логирование** - добавить систему логирования
6. **Аутентификация** - если требуется контроль доступа
7. **История действий** - сохранять историю уточнений
8. **Настройка звука** - изменить частоту, громкость или добавить кастомный звуковой файл

## Переменные окружения

### Backend
- `NATS_URL` - адрес NATS брокера (по умолчанию: nats://localhost:4222)
- `PORT` - порт сервера (по умолчанию: 3001)
- `FRONTEND_URL` - адрес frontend'а для CORS
- `DETAILS_IMAGES_PATH` - путь к папке с изображениями

### Frontend
- `VITE_API_URL` - адрес API сервера

## Заметки

- Приложение использует polling для получения статуса (каждые 500мс)
- Изображения хранятся локально в папке `images/`
- NATS используется для push-уведомлений от системы детекции
