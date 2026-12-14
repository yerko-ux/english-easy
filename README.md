# 🦉 English Easy · v1.1.0

A Duolingo-style web app for learning English. **All learner-facing interface text and exercise clues are in English** for full immersion.

## Run the app

Requirements: Windows, Google Chrome or Microsoft Edge, and an internet connection.

1. Extract the ZIP file. Do not run the app from inside the ZIP.
2. Double-click `INICIAR.bat`.
3. On first launch, choose a database if prompted: `1` for PostgreSQL or `2` for the built-in database.
4. The app opens in Chrome or Edge. Create an account and sign in.

Keep the terminal window open while using the app. Close it to stop the app. If Node.js is not installed, the launcher downloads a portable version and verifies its SHA-256 fingerprint.

To switch databases or update the PostgreSQL password, double-click `CAMBIAR_BASE_DE_DATOS.bat`.

## Activities

- **Emoji Practice:** learn words using emoji clues instead of picture flash cards.
- **Sentences:** practice complete English sentences.
- **Questions & Answers:** respond to questions in natural English.
- **Common Phrases:** practice useful everyday expressions.
- **Build Questions:** learn question structures through guided examples and answer-by-answer practice.
- **Karaoke Practice:** six built-in audio tracks (including the four new songs supplied for this update), plus the option to add your own lyrics and audio or MP4.
- **Karaoke difficulty progression:** Easy displays synchronized lines, Medium displays complete verses, and Hard challenges you to sing from memory. Finishing a song unlocks the next level for that song.
- **Karaoke player:** song timeline with first-lyric and verse markers, dragging to seek, 10-second rewind/forward, pause, and restart. Switching the microphone on/off does not restart the music.
- **Three difficulty levels:** Basic, Intermediate, and Advanced. You can progress continuously or jump directly to another level.
- **Three practice modes:** Writing (English dictation), Pronunciation (microphone), and Listening (English phrase recognition).
- **Login and progress tracking.** Learner progress is saved in the database.
- **Competitions:** create a competition, share its six-letter code, and compare scores on a ranking board.

### Karaoke practice and timing

The microphone keeps retrying during silent introductions. Lyric recognition is a rough indication of speech accuracy, **not** a professional assessment of pitch or rhythm. The song cues are approximate and can be shifted forward or backward in two-second increments in the right-hand panel. Use headphones. Chrome or Edge and microphone permission are required.

In Hard mode, **Reduce vocals** attempts to lower centrally mixed singing while the same audio continues playing. This is an approximate stereo effect; it does not deliver a truly vocal-free studio instrumental.

On laptop/desktop the karaoke screen is designed to fit within the available viewport. Other longer forms may use their own inner scrolling area so the main navigation stays in place.

## Technologies

| Area | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router |
| Backend | Node.js, Express 5, TypeScript |
| Database | PostgreSQL or embedded PGlite |
| Security | bcrypt, JWT in httpOnly cookie, Helmet, rate limiting, Zod validation |
| Voice | Browser Web Speech API |
| Quality | Vitest, Supertest, node:test, ESLint, Prettier |

## Developer commands

Requires Node.js 22 or later.

```bash
npm install
npm run dev          # backend :3000 + frontend :5173
npm run build        # build frontend and backend
npm start            # production server on :3000
npm run verificar    # type checks, lint, and tests
npm run bd:reiniciar # deletes and recreates the database; confirmation required
```

Configuration is in `backend/.env` (see `backend/.env.example`). Without `DATABASE_URL`, the app uses the built-in database in `backend/datos-locales/`.

## Database migrations

Files in `base-de-datos/migraciones/` are applied automatically in order, once per database. Applied migrations are recorded, so existing user data is preserved. **Do not edit a migration that has already been applied.** Add a new numbered SQL file for future content or schema changes.

Current migrations:

- `001_esquema.sql`: tables, constraints, and views.
- `002_datos_iniciales.sql`: catalogs and 126 starter exercises.
- `003_indices_y_regla_de_acierto.sql`: foreign-key indexes and scoring function.
- `004_interfaz_en_ingles.sql`: English category, level, and mode names.
- `005_emoji_practice.sql`: emoji-only word clues and the Emoji Practice category name.

## Project structure

```text
├─ INICIAR.bat
├─ CAMBIAR_BASE_DE_DATOS.bat
├─ scripts/
├─ base-de-datos/migraciones/
├─ backend/src/
│  ├─ bd/
│  ├─ evaluacion/
│  └─ modulos/
├─ backend/pruebas/
├─ frontend/src/
│  ├─ componentes/
│  ├─ paginas/
│  ├─ hooks/
│  ├─ api/
│  └─ estilos/
└─ docs/
```

The technical documentation is available in `docs/Documentacion_Tecnica_EnglishEasy.pdf`.
