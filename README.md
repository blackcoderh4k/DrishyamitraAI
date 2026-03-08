# 🪷 Drishyamitra AI — AI-Powered Photo Management System

> **Drishyamitra** (Sanskrit: *दृश्यमित्र*, "Friend of Vision") is a full-stack, AI-driven personal photo manager inspired by Google Photos. It automatically recognises faces, organises your memories into smart albums, and lets you search or share photos using natural language.

![Tech Stack](https://img.shields.io/badge/Backend-Flask%20%7C%20Python-blue?style=flat-square)
![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20Vite-61DAFB?style=flat-square)
![AI](https://img.shields.io/badge/AI-DeepFace%20%7C%20Groq-orange?style=flat-square)
![Database](https://img.shields.io/badge/Database-PostgreSQL-336791?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## ✨ Features

| Feature | Description |
|---|---|
| 📸 **Photo Upload & Storage** | Upload JPG / PNG / WebP photos; files are stored with unique names to prevent overwrites |
| 🤖 **Automatic Face Recognition** | Powered by [DeepFace](https://github.com/serengil/deepface) + background Celery workers; faces are clustered into *People Albums* |
| 👥 **People Albums** | Browse all photos of a specific person, rename detected people, and see per-person photo counts |
| 🧠 **AI Chatbot (Natural Language Search)** | Ask questions like *"Show me photos of Aman from Diwali"* powered by [Groq LLaMA](https://console.groq.com/) |
| 📤 **Smart Photo Delivery** | Send matched photos via **Email** (Gmail) or **WhatsApp** (Twilio) directly from chat |
| 📊 **Dashboard & Stats** | Total photos, recognised people count, smart albums, and recent highlights at a glance |
| 🔍 **Photo Metadata** | View EXIF data — dimensions, format, file size, date taken, and camera model |
| 🗂️ **Smart Albums** | Auto-categorised albums by event name, screenshots, downloads, and more |
| 🔐 **JWT Authentication** | Secure token-based login / registration for every user |
| 🐳 **Fully Dockerised** | One command (`docker compose up`) brings up the entire stack |
| 📈 **Monitoring** | Prometheus + Grafana dashboards included out of the box |

---

## 🏗️ Architecture

```
┌───────────────────────────────────────────────────────┐
│                       Browser                         │
│              React + Vite (Port 5173)                 │
└────────────────────────┬──────────────────────────────┘
                         │ HTTP via Nginx (Port 80)
┌────────────────────────▼──────────────────────────────┐
│               Flask REST API (Port 5000)               │
│  /api/auth  /api/photos  /api/chat  /api/people        │
└──────┬──────────────────────────────┬─────────────────┘
       │                              │
┌──────▼──────┐              ┌────────▼────────┐
│ PostgreSQL  │              │  Redis (Cache / │
│  (Port 5432)│              │  Celery Broker) │
└─────────────┘              └────────┬────────┘
                                      │
                             ┌────────▼────────┐
                             │  Celery Worker  │
                             │ (Face Detection │
                             │  & Recognition) │
                             └─────────────────┘
```

### Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, React Router, Axios, Lucide Icons, TailwindCSS |
| **Backend** | Python 3, Flask, Flask-SQLAlchemy, Flask-CORS, PyJWT, Flask-Bcrypt |
| **AI / ML** | DeepFace (face detection & recognition), Groq API (LLaMA chatbot), Google APIs |
| **Database** | PostgreSQL 15 |
| **Task Queue** | Celery + Redis |
| **Delivery** | SMTP / Gmail, Twilio WhatsApp |
| **Infrastructure** | Docker, Docker Compose, Nginx (reverse proxy) |
| **Monitoring** | Prometheus, Grafana, pgAdmin 4 |

---

## 📁 Project Structure

```
Drishyamitra AI/
├── backend/                   # Flask API
│   ├── app.py                 # App factory & blueprint registration
│   ├── models.py              # SQLAlchemy models (User, Photo, Face, Person, DeliveryHistory)
│   ├── auth.py                # JWT auth routes & middleware
│   ├── routes_photo.py        # Photo CRUD, upload, metadata, dashboard stats
│   ├── routes_chat.py         # AI chatbot + smart photo delivery
│   ├── routes_people.py       # People albums API
│   ├── tasks.py               # Celery tasks (face detection & recognition)
│   ├── chatbot.py             # Groq LLaMA intent parser
│   ├── delivery.py            # Email & WhatsApp delivery helpers
│   ├── ai_service.py          # DeepFace face embedding service
│   ├── generate_token.py      # Google OAuth token generator
│   ├── requirements.txt       # Python dependencies
│   └── Dockerfile
│
├── frontend/                  # React App
│   ├── src/
│   │   ├── pages/             # Home, Login, Register, Gallery, People, Chat
│   │   ├── components/        # Reusable UI components
│   │   ├── App.jsx            # Routes & layout
│   │   └── api.js             # Axios instance with auth headers
│   ├── package.json
│   └── Dockerfile
│
├── nginx/
│   └── default.conf           # Reverse proxy config
├── prometheus.yml             # Prometheus scrape config
├── docker-compose.yml         # Full stack orchestration
├── .env.example               # ← Copy this to .env and fill in your secrets
└── README.md
```

---

## 🚀 Quick Start (Docker — Recommended)

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running
- (Optional) NVIDIA GPU + NVIDIA Container Toolkit for faster face recognition

### 1. Clone the Repository

```bash
git clone https://github.com/blackcoderh4k/DrishyamitraAI.git
cd DrishyamitraAI
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
# Open .env and fill in your API keys and credentials
```

See [Environment Variables](#-environment-variables) below for a full reference.

### 3. Start the Stack

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| **Frontend** | http://localhost:5173 |
| **Backend API** | http://localhost:5000 |
| **pgAdmin** | http://localhost:5050 (admin@drishyamitra.com / admin) |
| **Grafana** | http://localhost:3000 |
| **Prometheus** | http://localhost:9090 |

---

## 🛠️ Manual Setup (Without Docker)

### Backend

```bash
cd backend
python -m venv venv
# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

Start the Flask development server (uses SQLite automatically on local):

```bash
python app.py
```

Start the Celery worker (requires Redis running locally):

```bash
celery -A tasks.celery_app worker --loglevel=info --concurrency=1
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and set the following:

| Variable | Description | Where to Get |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Set by Docker automatically |
| `REDIS_URL` | Redis connection string | Set by Docker automatically |
| `JWT_SECRET` | Secret key for signing JWTs | Generate with `python -c "import secrets; print(secrets.token_hex(32))"` |
| `GROQ_API_KEY` | Groq LLaMA API key | [console.groq.com/keys](https://console.groq.com/keys) (free tier available) |
| `EMAIL_SENDER` | Gmail address for sending photos | Your Gmail address |
| `EMAIL_APP_PASSWORD` | Gmail App Password (not your login password) | [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID | [console.twilio.com](https://console.twilio.com) |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token | [console.twilio.com](https://console.twilio.com) |
| `TWILIO_WHATSAPP_NUMBER` | Twilio WhatsApp sandbox number | Twilio Console → Messaging → Try it out → WhatsApp |

> ⚠️ **Never commit your real `.env` file.** The `.gitignore` already excludes it.

---

## 📡 API Reference

### Authentication — `/api/auth`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Create a new user account |
| `POST` | `/api/auth/login` | Log in; returns a JWT token |

### Photos — `/api/photos`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/photos/upload` | ✅ | Upload a new photo (triggers background face analysis) |
| `GET` | `/api/photos/` | ✅ | List all photos for the authenticated user |
| `DELETE` | `/api/photos/<id>` | ✅ | Delete a photo and its face embeddings |
| `GET` | `/api/photos/<id>/metadata` | ✅ | Get EXIF metadata for a photo |
| `GET` | `/api/photos/dashboard_stats` | ✅ | Aggregated stats for the dashboard |
| `POST` | `/api/photos/analyze_all` | ✅ | Re-run face analysis on all photos |
| `GET` | `/api/photos/<filename>` | — | Serve a photo file |

### People — `/api/people`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/people/` | ✅ | List all detected people with photo counts |
| `GET` | `/api/people/<id>/photos` | ✅ | Get all photos containing a specific person |
| `PUT` | `/api/people/<id>/rename` | ✅ | Rename a detected person |

### Chatbot & Delivery — `/api/chat`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/chat/query` | ✅ | Send a natural-language query to search or deliver photos |

**Example chat queries:**
- `"Show me all photos of Aman"`
- `"Send photos from Diwali to john@example.com"`
- `"WhatsApp photos of Mom to +919876543210"`

---

## 🧠 How Face Recognition Works

1. **Upload** — User uploads a photo via the frontend.
2. **Task Dispatch** — The Flask API creates a DB record and dispatches a `process_photo_task` to the Celery worker queue via Redis.
3. **Detection** — The Celery worker uses **DeepFace** to detect all faces in the image and extract 128-dimensional embeddings.
4. **Clustering** — Each embedding is compared against existing `Person` embeddings in the database. If a face is within a cosine-similarity threshold, it is assigned to that person; otherwise a new `Person` cluster is created.
5. **Albums** — The frontend's **People** page queries the API to display person thumbnails and the count of photos they appear in.

---

## 🗄️ Database Schema

```
User
 └── Photo (one user → many photos)
      └── Face (one photo → many faces)
           └── Person (many faces → one person cluster)

User
 └── DeliveryHistory (tracks email/WhatsApp delivery events)
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'feat: add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Open a Pull Request against `blackcoderh4k/DrishyamitraAI`

Please follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 👤 Author

**blackcoderh4k**  
🐙 GitHub: [@blackcoderh4k](https://github.com/blackcoderh4k)

---

> *"A picture is worth a thousand words — Drishyamitra remembers all of them."*
