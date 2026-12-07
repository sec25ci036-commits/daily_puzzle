# 🧩 Daily Puzzle Platform

Five puzzle games, **10 levels each**. Finish a level to unlock the next one. Solve at least one level a day to build a streak, earn badges, and climb the leaderboard.

- **Frontend:** React (Vite), React Router, Tailwind CSS, Axios
- **Backend:** Node.js, Express, JWT, bcrypt, SQLite (Node's built-in `node:sqlite`, nothing to compile)
- **Games:** Riddle, Word Guess, Number Sequence, Emoji Decoder (Tamil movies), Scrambled Word

## Requirements

- Node.js 22.5 or newer (works on Node 22, 24 and 26)

## Setup and run

Open **two terminals** in VS Code, both starting from the main `daily-puzzle` folder.

**Terminal 1: backend**
```bash
cd server
npm install
cp .env.example .env      # Windows PowerShell: copy .env.example .env
npm run dev               # http://localhost:5000
```

**Terminal 2: frontend**
```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

Open http://localhost:5173, create an account and play. The Vite dev server proxies `/api` to port 5000, so no CORS setup is needed. The SQLite file (`server/data.sqlite`) is created automatically on first start.

### Run the backend tests
```bash
cd server
npm test
```
Covers Wordle feedback, streak rules, the 10 levels per game, level locking, answer reveal after the last try, the database upgrade from older versions, a full HTTP flow and the forgot/reset password flow. It uses a temporary database.

## Environment variables

### server/.env
| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `JWT_SECRET` | dev fallback | **Set a long random string in production** |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin, also used in reset links |
| `DB_PATH` | `./data.sqlite` | SQLite file location |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | empty | Email server for password reset emails. Leave `SMTP_HOST` empty in development |
| `NODE_ENV` | unset | Set to `production` when deploying |

### client/.env (optional)
| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API origin when it is not proxied, e.g. `https://api.example.com` |

## How the levels work

- Each game has **10 levels**. Level N is the Nth puzzle of that game in `server/src/data/puzzles.json`.
- **Levels unlock in order.** Level 1 is open. A level counts as done when you **solve it or run out of tries**, and then the next level unlocks.
- **Tries:** 3 per level (6 for Word Guess). After the last wrong try, the **answer is revealed** and you can move on. No points are given for a revealed level.
- Progress is saved, so you can leave and continue later. Finished levels can be reviewed from the level map but not replayed.
- **Answers are checked on the server.** The API never sends an answer to the browser while a level is still being played. It is sent only after the tries run out.

## Other rules

- **Streak:** solving **at least one level per day** (IST) keeps the daily streak alive. +1 if you solved yesterday, reset to 1 if you missed a day. Extra solves on the same day add to total solves but not to the streak. A lapsed streak shows as 0 on the leaderboard and header.
- **Score:** 100 points, minus a penalty per extra try (12 for Word Guess, 30 for the others), minus 20 for using the hint (not available in Word Guess). Minimum 10.
- **Badges:** 7, 30 and 100-day streaks.
- **Share:** copies a Wordle-style result for the level to the clipboard (no answer inside).

## Game notes

- **Word Guess** has a built-in "How to play" guide (rules, color meanings, an example and the round workflow) and shows a free one-line clue about the hidden word above the board.
- **Emoji Decoder** uses Tamil movies only. Each puzzle shows the emoji plus the **actor, actress and director** as clues.
- To add or change puzzles, edit `server/src/data/puzzles.json`. Keep 10 puzzles per game. The `answer` field can list accepted spellings separated by `|`, and an optional `display` field sets the text shown when the answer is revealed.

## Password reset

1. On the login page, click **Forgot password?** and enter your email.
2. The server creates a random token (valid 1 hour, single use, only its SHA-256 hash is stored) and emails a link like `http://localhost:5173/reset-password/<token>`.
3. The same message is returned whether or not the email has an account.

**Without an SMTP server (development):** the link is printed in the server terminal, and the Forgot Password page shows a "Reset my password" button directly. This only happens when `SMTP_HOST` is empty and `NODE_ENV` is not `production`.

**With email:** set the `SMTP_*` variables in `server/.env`. Any SMTP provider works.

Password fields have a show/hide eye button.

## API

| Method | Route | Auth | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | no | `{ name, email, password }` |
| POST | `/api/auth/login` | no | `{ email, password }` |
| GET | `/api/auth/me` | yes | |
| POST | `/api/auth/forgot-password` | no | `{ email }` |
| POST | `/api/auth/reset-password` | no | `{ token, password }` |
| GET | `/api/puzzle/games` | optional | Dashboard: progress in all 5 games |
| GET | `/api/puzzle/:game/levels` | optional | Level map: each level is `solved`, `failed`, `current` or `locked` |
| GET | `/api/puzzle/:game/levels/:level` | optional | One level and your saved guesses. 403 if still locked |
| POST | `/api/puzzle/submit` | yes | `{ game, level, answer }`. Includes `answer` only when the tries ran out |
| POST | `/api/puzzle/hint` | yes | `{ game, level }`. Reveals the hint, costs 20 points |
| GET | `/api/leaderboard?type=current\|longest\|total` | no | |
| GET | `/api/profile` | yes | Stats, badges, game progress, solved days for the heatmap |

Games: `riddle`, `wordguess`, `sequence`, `emoji`, `scramble`.

## Database

`users`, `attempts`, `badges` and `password_resets`. `attempts` has one row per user, per game, per level (`UNIQUE(user_id, game, level)`), with `guesses` stored as JSON so a reload restores the board, plus `hint_used`. Databases from earlier versions are upgraded automatically on startup, and old results are converted into levels.

All SQL lives in `server/src/models/`. To move to PostgreSQL, replace `server/src/db/index.js` and the model files (the `?` placeholders become `$1`, `$2`, and the functions become async). Controllers and utils stay as they are.

## Folder structure

```
daily-puzzle/
├── server/
│   ├── src/
│   │   ├── server.js, app.js, config.js
│   │   ├── data/puzzles.json
│   │   ├── db/index.js
│   │   ├── models/        userModel, attemptModel, badgeModel, passwordResetModel
│   │   ├── controllers/   auth, puzzle, leaderboard, profile
│   │   ├── routes/
│   │   ├── middleware/    auth.js, errorHandler.js
│   │   └── utils/         dateUtils, puzzleUtils, answerChecker, streak, scoring, badges, validators, mailer
│   └── test/smoke.test.js
└── client/
    └── src/
        ├── api/           axios client
        ├── context/       AuthContext
        ├── components/    Header, GameCard, LevelMap, WordGuess, HowToPlay, TextGame, PasswordInput, Heatmap, ResultPanel, ShareButton
        ├── pages/         DashboardPage, PlayPage, LeaderboardPage, ProfilePage, AuthPages, PasswordPages
        └── utils/games.js game colours and share text
```

## Not included

The optional **friends leaderboard** and **replaying finished levels** are not included.

## Known limits

- Word Guess accepts any 5 letters (there is no dictionary check).
- No rate limiting on login or forgot-password. Add `express-rate-limit` before going public.
- Real SMTP email sending is untested here. Without SMTP the reset link is printed in the server terminal.
