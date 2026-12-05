# 🎓 ScholarTrack: Scholarship & Application Tracker

A full-stack web app for students to track scholarship applications, deadlines, required documents and to-do checklists.

**Group members:**
- Uswa Ejaz
- _Partner name_

## Features

| Requirement | Implementation |
|---|---|
| User Authentication | Register / Login / Logout with DRF Token Authentication |
| CRUD Operations | Scholarships, Documents and Checklist items (create, read, update, delete) |
| API Integration | React frontend calls the Django REST API using the Fetch API |
| Database Connectivity | SQLite through Django ORM models |
| Form Validation | Client-side (React) and server-side (DRF serializers) |
| Navigation Routing | React Router with protected routes and a 404 page |
| Error Handling | API errors shown in the UI, retry buttons, loading states, server-down message |
| Responsive Design | CSS3 Grid/Flexbox, mobile menu, table → cards on phones |
| File Uploading *(optional)* | Upload CVs, transcripts etc. (PDF/DOC/JPG/PNG, max 5 MB) |
| Charts & Graphs *(optional)* | Dashboard bar chart and donut chart (Recharts) |
| AI/ML Features *(optional)* | **AI link reader**: paste a scholarship link → Google Gemini fills in the form and lists the required documents, which become checklist tasks (auto-linked to matching documents you already have) |
| Calendar view | Month calendar of application deadlines and checklist due dates |

## Tech stack

- **Frontend:** React (Vite), React Router, CSS3 (custom "library café" theme), Fetch API, Recharts, Fontsource (Lora + Pixelify Sans)
- **Backend:** Django, Django REST Framework, django-cors-headers
- **Database:** SQLite
- **Version control:** Git & GitHub

## Project structure

```
scholartrack/
├── backend/               # Django + DRF
│   ├── config/            # settings, root urls
│   └── tracker/           # models, serializers, views, urls, ai.py (Gemini)
└── frontend/              # React
    └── src/
        ├── api.js         # fetch wrapper + error handling
        ├── context/       # AuthContext (login state)
        ├── components/    # Navbar, ProtectedRoute, Loading/Error UI
        └── pages/         # Login, Register, Dashboard, Scholarships, ScholarshipForm,
                           # ScholarshipDetail, Documents, Calendar, NotFound
```

## How to run

You need **Python 3.10+** and **Node.js 20.19+ or 22+** (check with `node -v`).

### 1. Backend (terminal 1)

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser   # optional, for /admin
python manage.py runserver
```

API runs at http://127.0.0.1:8000/api/

#### Turning on the AI link reader (optional)

1. Get a free API key at https://aistudio.google.com/apikey
2. In the `backend` folder, copy `.env.example` to a new file named `.env`
3. Paste your key: `GEMINI_API_KEY=your-key-here`
4. Restart `python manage.py runserver`

`.env` is in `.gitignore`, so your key is never uploaded to GitHub.
Everything else works without a key; the AI box just shows a "not set up" message.

### 2. Frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register/` | Create account, returns token |
| POST | `/api/auth/login/` | Login, returns token |
| POST | `/api/auth/logout/` | Delete token |
| GET / POST | `/api/scholarships/` | List (supports `?search=` and `?status=`) / create |
| GET / PUT / PATCH / DELETE | `/api/scholarships/<id>/` | Single scholarship |
| GET / POST | `/api/scholarships/<id>/checklist/` | Checklist for a scholarship |
| GET / PATCH / DELETE | `/api/checklist/<id>/` | Single checklist item |
| GET / POST | `/api/documents/` | List / upload document (multipart) |
| GET / PATCH / DELETE | `/api/documents/<id>/` | Single document |
| GET | `/api/stats/` | Dashboard numbers |
| GET | `/api/calendar/?start=YYYY-MM-DD&end=YYYY-MM-DD` | Deadlines and task due dates in a date range |
| POST | `/api/ai/read-link/` | `{"url": "...", "text": "..."}` → details + required documents read by Gemini |

All endpoints except register/login require the header `Authorization: Token <token>`. Each user only sees their own data.

## Screenshots

_Add screenshots in a `screenshots/` folder and link them here._
