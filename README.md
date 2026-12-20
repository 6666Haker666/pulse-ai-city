# PULSE AI

Personal AI assistant for its owner. Current deployment uses a static PWA frontend, a Supabase Edge Function as the private API gateway, and a model provider configured only on the server.

## Current components

- `index.html`: mobile-first chat UI, local chat history, local owner memory, browser speech input/output.
- `manifest.webmanifest`, `icon.svg`, `sw.js`: installable PWA shell and offline UI cache.
- `.github/workflows/deploy-pages.yml`: automatic GitHub Pages deployment on pushes to `main`.
- Supabase Edge Function `pulse-ai`: validates Telegram Mini App init data, restricts access to the owner, and proxies chat requests to a configured model provider.

## Собственная модель PULSE (экспериментальная основа)

В `training/` добавлен отдельный конвейер для обучения небольшой языковой модели с нуля: собственный токенизатор и случайно инициализируемые веса GPT-style модели. Он не загружает веса Gemini, Llama или другой готовой модели. Минимальный `seed.jsonl` проверяет только работоспособность конвейера и не создаёт полноценный интеллект. Для реального обучения нужны большой лицензированный корпус, GPU-время, длительное обучение и оценка качества. Память приложения и база знаний не меняют веса модели автоматически.

**Важно:** текущая Edge Function `pulse-ai` пока остаётся прежним шлюзом к внешнему провайдеру, если он настроен. Новый scratch-training pipeline ещё не подключён к чату и сам по себе не создаёт готовую нейросеть.

## Model provider secrets

Add exactly one provider key in Supabase Dashboard → Edge Functions → Secrets. Never put provider keys in this repository or frontend.

Supported environment variables:
- `GEMINI_API_KEY` (preferred first choice; Gemini API)
- `GROQ_API_KEY`
- `OPENROUTER_API_KEY`

The function selects the first configured provider in that order. Without a provider key, the API reports `MODEL_NOT_CONFIGURED` and does not fabricate AI responses.

## Telegram Mini App

The frontend loads the official Telegram Web Apps SDK and sends `Telegram.WebApp.initData` to the server. The server validates Telegram's HMAC signature and checks the owner ID. A bot menu button / Mini App URL still has to be configured in BotFather to launch this site inside Telegram.

Set the bot's Web App URL to:

`https://6666haker666.github.io/pulse-ai-city/`

Do not paste the bot token into GitHub files or chat messages. The deployed function reads the existing `PULSE_BOT_TOKEN` secret from Supabase.

## Memory and privacy

- Current conversation history and owner notes are stored in the browser's local storage on the device.
- The owner notes are sent to the model API as context with each chat request.
- Cloud conversation storage is not enabled yet because database administration currently returns a PostgreSQL authentication error. No database tables were changed.
- The frontend is public static content; access control is enforced by the Edge Function, not by hiding the page.

## Important limitations

- This is not a model trained from scratch. It uses a configured external inference provider through a private server-side proxy.
- Web search, file analysis, autonomous computer use, and true realtime voice are not implemented yet.
- Free model-provider quotas can change and are not unlimited.
