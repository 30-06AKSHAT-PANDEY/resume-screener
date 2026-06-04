# AI Resume Screener

A full-stack AI-powered resume screening system using Spring Boot, React, MySQL, FAISS, and LangChain.

## Architecture

```
React (Vite)  ──► Spring Boot (8080)  ──► MySQL
                        │
                        └──► Python Bridge (5001)
                                  ├── FAISS  (vector search)
                                  ├── LangChain  (NLP chains)
                                  └── OpenAI / Gemini  (LLM)
```

## Features

- Upload PDF/DOCX resumes → text extraction via Apache PDFBox / Apache POI
- Skill extraction via LangChain + LLM (GPT-4o or Gemini 1.5 Pro)
- FAISS HNSW vector index for fast semantic candidate search
- Weighted scoring: semantic (40%) + skills (30%) + experience (20%) + education (10%)
- AI-generated tailored interview questions per candidate+job pair
- JWT authentication
- Full React UI with drag-and-drop upload, job management, ranking dashboard

---

## Quick Start (Docker)

### 1. Prerequisites
- Docker + Docker Compose
- An OpenAI or Gemini API key

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env and add your API key
```

### 3. Run everything

```bash
docker-compose up --build
```

Access the app at **http://localhost**

---

## Local Development (without Docker)

### MySQL

```bash
# Start MySQL locally, then create the database:
mysql -u root -p -e "CREATE DATABASE resume_screener;"
```

### Python Bridge

```bash
cd python-bridge
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your API key
python app.py
# Runs on http://localhost:5001
```

### Spring Boot Backend

```bash
cd backend
# Edit src/main/resources/application.properties with your DB + API keys
./mvnw spring-boot:run
# Runs on http://localhost:8080
# Swagger UI: http://localhost:8080/swagger-ui.html
```

### React Frontend

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login, get JWT |
| POST | `/api/candidates/upload` | Upload resume (multipart) |
| GET  | `/api/candidates` | List all candidates |
| GET  | `/api/candidates/:id` | Get candidate + skills |
| POST | `/api/jobs` | Create job |
| GET  | `/api/jobs` | List jobs |
| POST | `/api/screening/jobs/:id/screen` | Run AI screening |
| GET  | `/api/screening/jobs/:id/rankings` | Get ranked results |
| POST | `/api/screening/jobs/:jobId/candidates/:cId/questions` | Generate interview questions |

Full Swagger docs available at `/swagger-ui.html`.

---

## Python Bridge Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /extract-skills` | Extract skills from resume text |
| `POST /extract-structured` | Parse years of experience, education, etc. |
| `POST /index-candidate` | Add candidate embedding to FAISS |
| `POST /search-candidates` | Top-K FAISS similarity search against a JD |
| `POST /similarity` | Cosine similarity between two texts |
| `POST /generate-questions` | LangChain interview question generation |

---

## Scoring Formula

```
Final Score = (0.40 × semantic_similarity)
            + (0.30 × skills_overlap)
            + (0.20 × experience_match)
            + (0.10 × education_match)
```

- `semantic_similarity`: cosine similarity of FAISS embeddings (resume vs JD)
- `skills_overlap`: matched required skills / total required skills
- `experience_match`: candidate years / required years (capped at 100)
- `education_match`: education level rank comparison

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts |
| Backend | Spring Boot 3.2, Spring Security, Spring Data JPA |
| Database | MySQL 8 |
| PDF Parsing | Apache PDFBox, Apache POI |
| Vector Search | FAISS (HNSW index) |
| NLP / LLM | LangChain, OpenAI GPT-4o / Google Gemini 1.5 Pro |
| Auth | JWT (jjwt) |
| Container | Docker, Docker Compose, Nginx |

---

## Project Structure

```
resume-screener/
├── backend/                    Spring Boot
│   └── src/main/java/com/screener/
│       ├── controller/         REST endpoints
│       ├── service/            Business logic
│       ├── model/              JPA entities
│       ├── repository/         Spring Data JPA
│       └── config/             Security, JWT, CORS
├── python-bridge/              Flask AI sidecar
│   ├── app.py                  Flask routes
│   ├── faiss_service.py        FAISS HNSW index
│   └── langchain_chains.py     LLM chains
└── frontend/                   React + Vite
    └── src/
        ├── pages/              Full-page views
        ├── components/         Shared components
        ├── api/                Axios API layer
        └── hooks/              Auth context
```
