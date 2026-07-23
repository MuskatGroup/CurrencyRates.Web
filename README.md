# CurrencyRates.Web

Демо-фронтенд (Vite + React + TypeScript) для презентации стека CurrencyRates через API Gateway.

## Возможности

- Регистрация / вход / выход (JWT в `localStorage`)
- Добавление и удаление favorites по CharCode (`USD`, `EUR`, …)
- Просмотр курсов `GET /api/finance/rates`

## Локальный запуск

Нужен поднятый Gateway на `http://localhost:5000` (через Orchestrator или локально).

```bash
npm install
npm run dev
```

Откроется `http://localhost:5173`. Vite проксирует `/api` и `/health` на Gateway.

## Docker

Образ: multi-stage Node build → nginx. Nginx отдаёт SPA и проксирует `/api` на сервис `gateway:8080` (same-origin для браузера).

В Orchestrator: порт **3000**.

## Переменные

| Переменная | Где | Описание |
|------------|-----|----------|
| `VITE_DEV_PROXY_TARGET` | `npm run dev` | Upstream Gateway (по умолчанию `http://localhost:5000`) |
| `WEB_HOST_PORT` | compose | Порт на хосте (по умолчанию `3000`) |
