# FL Check Web

Мини-приложение "Проверка ФЛ" в стилистике личного кабинета:
- загрузка регионов,
- pre-check через IRBIS,
- создание заказа на проверку ФЛ.

## Локальный запуск

```bash
npm install
npm run dev
```

По умолчанию откроется на `http://localhost:3200`.

## Переменные окружения

Скопируйте `.env.example` в `.env`:

```bash
BACKEND_BASE_URL=https://helpfulpeople.ru
```

## Быстрый деплой на Vercel (Hobby, free)

```bash
npx vercel
```

Или в прод:

```bash
npx vercel --prod
```
