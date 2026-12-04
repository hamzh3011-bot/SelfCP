# AGENTS.md

## Repository layout

- The files at the repo root (`DatasetModule.py`, `Trainer.py`, `main.py`, `config-blue.yaml`, …) are a **legacy ML research project** and are unrelated to the web app. Do not run or modify them.
- The school platform lives entirely in `school-platform/`:
  - `school-platform/backend` — FastAPI + SQLAlchemy + SQLite (Python 3.12)
  - `school-platform/frontend` — React 18 + Vite + TypeScript (no UI framework; hand-written CSS design system)

## Run it (sandbox)

```bash
docker compose -f docker-compose.base44.yml up -d --build
```

- `web` → http://localhost:3000 (Vite dev server, proxies `/api` to `api:8000`)
- `api` → http://localhost:8000 (`/api/health`, OpenAPI at `/docs`)
- The API container mounts the repo source and runs `uvicorn --reload`; the web container runs `npm run dev`.
- The SQLite file lives in the `api-data` Docker volume (`/app/data/school.db`), so it survives container restarts.

### Reset the demo data

Demo data is seeded automatically only when the `users` table is empty.

```bash
docker compose -f docker-compose.base44.yml down
docker volume rm hajieh-fatemeh-school_api-data
docker compose -f docker-compose.base44.yml up -d
```

## Demo accounts

| Role | Username | Password |
| --- | --- | --- |
| مدیر مدرسه | `admin` | `admin1234` |
| معلم | `teacher` | `teacher1234` |
| دانش‌آموز | `student` | `student1234` |
| والدین | `parent` | `parent1234` |

Login also accepts the user's mobile number. Persian/Arabic digits are normalized to Latin before sending.

## Checks

```bash
docker compose -f docker-compose.base44.yml exec -T web npx tsc --noEmit
docker compose -f docker-compose.base44.yml exec -T web npm run build   # then delete frontend/dist
curl -s http://localhost:8000/api/health
```

## Non-obvious notes

- **Persian dates:** `Intl.DateTimeFormat('fa-IR', …)` in this environment returns the parts in an unexpected order (`۱۴۰۵ آذر ۱۳`). `src/lib/format.ts` therefore extracts the Jalali year/month/day with `en-u-ca-persian` and composes the label itself (`جمعه ۱۳ آذر ۱۴۰۵`). Do not switch back to a single `fa-IR` format call.
- **Numbers:** all UI numbers go through `faNumber`/`faPercent`/`faScore`; year labels use `toPersianDigits` because `faNumber` would insert a thousands separator (۱٬۴۰۵).
- **Font:** Vazirmatn woff2 files are vendored in `frontend/public/fonts` and declared in `styles/tokens.css`; there is no CDN dependency.
- **Auth:** JWT (HS256) signed with `SECRET_KEY`. A development placeholder lives in `.env.base44-defaults`; the platform secret in `/run/base44/app.env` is loaded after it and wins. Rotating the secret invalidates existing tokens (users must sign in again).
- **Preview host:** Vite reads `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` from the environment (passed through in compose) to accept the preview hostname. No host allowlist is hardcoded.
- **Single origin:** the browser only talks to port 3000; Vite proxies `/api` to the API, so there is no CORS or cookie cross-site issue.
- **`BASE44_PREVIEW_MODE`** is passed into both services but is not used to change application behaviour.

## Roadmap

All planned stages are built:

- **Stage 1:** visual identity, login, app shell, admin dashboard.
- **Stage 2:** students, teachers, classes, subjects (CRUD + archives).
- **Stage 3:** grades/report cards, attendance, assignments & exams, announcements.
- **Stage 4:** teacher, student and parent panels (read/write scoped to the signed-in user).
- **Stage 5:** SMS (simulated), offline smart assistant, live classroom (local camera), tuition, settings.

### Section map

| Area | Frontend | Backend router |
| --- | --- | --- |
| Students / teachers / classes / subjects | `pages/admin/*` | `students.py`, `teachers.py`, `classes.py`, `subjects.py` |
| Grades, attendance, assignments | `components/GradesManager`, `AttendanceManager`, `AssignmentsManager` | `grades.py`, `attendance.py`, `assignments.py` |
| Announcements, messages, SMS | `AdminAnnouncementsPage`, `MessagesView`, `AdminSmsPage` | `announcements.py`, `messages.py`, `sms.py` |
| Tuition | `AdminTuitionPage`, `ParentTuitionPage` | `tuition.py`, `panels.py` |
| Panels & schedules | `pages/teacher|student|parent/*` | `panels.py` |
| Assistant, live, resources, settings | `AssistantChat`, `LivePage`, `LiveRoomPage`, `ResourcesManager` | `assistant.py`, `live.py`, `resources.py`, `settings.py` |

## Implementation notes

- **Seeding:** `seed.py` runs only when `users` is empty; `seed_extras_if_empty` fills the newer tables only when `timetable_slots` is empty, so an existing SQLite volume gains the new demo data on restart. `ensure_demo_links` keeps the demo teacher teaching the demo student's math class so teacher/student/parent panels and messages line up.
- **Teacher scope:** `/api/classes`, `/api/subjects`, `/api/grades`, `/api/attendance` and `/api/assignments` automatically restrict a teacher to their own classes/subjects; admins see everything. The panels rely on this.
- **Access control:** students and parents can only read their own linked student (`Student.user_id` / `Student.parent_user_id`). `common.can_view_student` guards report cards.
- **Assistant:** `/api/assistant/chat` is a deterministic, data-aware rule engine (no external LLM/key). Replies pass through a Persian-digit formatter; keep sentence periods separate from the decimal separator `٫`.
- **SMS** writes `sms_logs` rows only (no provider). **Live classroom** streams the local camera with `getUserMedia`; there is no media server, and class chat is local component state.
- **Student codes** must be rendered with `toPersianDigits` (not `faNumber`, which inserts thousands separators).
- **Tests/checks:** `docker compose -f docker-compose.base44.yml exec -T web npx tsc --noEmit` and `npm run build` (delete `frontend/dist` afterwards).
