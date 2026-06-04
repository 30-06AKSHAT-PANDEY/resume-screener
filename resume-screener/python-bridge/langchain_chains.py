"""
LangChain chains for:
- Skill extraction from resume text
- Structured resume parsing
- Interview question generation
"""

import json
import re
from langchain.prompts import ChatPromptTemplate
from langchain.schema.output_parser import StrOutputParser


# ─── Skill Extraction ─────────────────────────────────────────────────────────

SKILL_EXTRACTION_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert HR analyst. Extract all technical and professional skills from the resume text.
Return ONLY a JSON array of skill strings. No explanation, no markdown, no code fences.
Example: ["Python", "React", "SQL", "Docker", "Communication", "Agile"]"""),
    ("human", "Resume text:\n\n{text}\n\nReturn the JSON array of skills:")
])


def extract_skills_chain(llm, text: str) -> list[str]:
    chain = SKILL_EXTRACTION_PROMPT | llm | StrOutputParser()
    try:
        raw = chain.invoke({"text": text[:6000]})
        raw = raw.strip().strip("`").strip()
        if raw.startswith("json"):
            raw = raw[4:]
        skills = json.loads(raw)
        if isinstance(skills, list):
            return [str(s).strip() for s in skills if s]
    except Exception as e:
        print(f"Skill extraction parse error: {e}, raw={raw[:200]}")
        # Fallback: regex
        return _regex_skill_fallback(text)
    return []


def _regex_skill_fallback(text: str) -> list[str]:
    common = [
        "Python", "Java", "JavaScript", "TypeScript", "React", "Angular", "Vue",
        "Spring Boot", "Node.js", "SQL", "MySQL", "PostgreSQL", "MongoDB",
        "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Git", "REST API",
        "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "LangChain",
        "FAISS", "OpenAI", "Gemini", "Agile", "Scrum", "CI/CD", "Linux",
        "C++", "C#", ".NET", "Go", "Rust", "Kotlin", "Swift", "Redis", "Kafka"
    ]
    found = []
    text_lower = text.lower()
    for skill in common:
        if skill.lower() in text_lower:
            found.append(skill)
    return found


# ─── Structured Extraction ────────────────────────────────────────────────────

STRUCTURED_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """Extract structured information from this resume. Return ONLY valid JSON with these exact keys:
{
  "years_experience": <integer or null>,
  "education_level": "<highest degree: high school|associate|bachelor|master|phd or null>",
  "current_role": "<current or most recent job title or null>",
  "summary": "<2-3 sentence professional summary>"
}
No markdown, no code fences, just the JSON object."""),
    ("human", "Resume:\n\n{text}")
])


def extract_structured_chain(llm, text: str) -> dict:
    chain = STRUCTURED_PROMPT | llm | StrOutputParser()
    try:
        raw = chain.invoke({"text": text[:6000]})
        raw = raw.strip().strip("`")
        if raw.startswith("json"):
            raw = raw[4:]
        return json.loads(raw)
    except Exception as e:
        print(f"Structured extraction error: {e}")
        return {}


# ─── Interview Question Generation ───────────────────────────────────────────

QUESTION_GEN_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a senior technical recruiter and interview coach.
Generate exactly {count} tailored interview questions for the candidate based on their resume and the job description.

Rules:
- Mix of: technical (40%), behavioral (30%), skill-gap (20%), experience-validation (10%)
- Questions should be specific to THEIR background, not generic
- Skill-gap questions address skills required by the job but missing from the resume
- Include difficulty 1-5 (1=easy, 5=hard)

Return ONLY a JSON array like:
[
  {{"question": "...", "category": "technical", "difficulty": 3}},
  {{"question": "...", "category": "behavioral", "difficulty": 2}}
]
No markdown, no code fences."""),
    ("human", """Candidate: {candidate_name}

RESUME:
{resume_text}

JOB DESCRIPTION:
{job_description}

Generate {count} interview questions:""")
])


def generate_interview_questions_chain(
        llm, resume_text: str, job_description: str,
        candidate_name: str, count: int = 10) -> list[dict]:
    chain = QUESTION_GEN_PROMPT | llm | StrOutputParser()
    try:
        raw = chain.invoke({
            "candidate_name": candidate_name,
            "resume_text": resume_text[:4000],
            "job_description": job_description[:2000],
            "count": count
        })
        raw = raw.strip().strip("`")
        if raw.startswith("json"):
            raw = raw[4:]
        questions = json.loads(raw)
        if isinstance(questions, list):
            return questions
    except Exception as e:
        print(f"Question generation error: {e}")
        return _fallback_questions(count)
    return []


def _fallback_questions(count: int) -> list[dict]:
    defaults = [
        {"question": "Tell me about your most challenging technical project.", "category": "technical", "difficulty": 3},
        {"question": "How do you handle tight deadlines and competing priorities?", "category": "behavioral", "difficulty": 2},
        {"question": "Describe a time you had to learn a new technology quickly.", "category": "behavioral", "difficulty": 2},
        {"question": "What's your approach to code review and quality assurance?", "category": "technical", "difficulty": 2},
        {"question": "How do you stay updated with industry trends?", "category": "behavioral", "difficulty": 1},
    ]
    return defaults[:count]
