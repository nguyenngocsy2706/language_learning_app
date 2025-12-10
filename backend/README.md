# Language Learning App — Backend

This folder contains the backend API for the Language Learning App.

## Quick start

1. Copy or create `.env` from `.env.example` and fill in real values:

```text
MONGODB_URI=mongodb://localhost:27017/language_app
PORT=5000
JWT_SECRET=change_this_to_a_strong_secret
GOOGLE_CLIENT_ID=your_google_client_id
GEMINI_API_KEY=your_gemini_api_key
NODE_ENV=development
```

2. Install dependencies and run in dev mode:

```bash
cd backend
npm install
npm run dev
```

3. API will be available at `http://localhost:5000` (or `PORT` you specified).

## Notes

- Use `.env.example` as a template. Do NOT commit your real `.env` to source control.
- The app includes basic rate limiting for auth and AI endpoints.
- The AI endpoints require a valid `GEMINI_API_KEY` (see README of the API provider for how to obtain one).

## Tests

There are currently no automated tests. Recommended next steps:
- Add unit tests for models and controllers using Jest + mongodb-memory-server.
- Add a CI pipeline that runs tests and linting on PRs.
