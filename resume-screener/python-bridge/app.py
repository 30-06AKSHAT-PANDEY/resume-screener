"""
Python AI Bridge — Flask service for FAISS vector search + LangChain NLP.
Spring Boot calls this service over HTTP on localhost:5001.
"""

import os
import json
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# ─── Lazy imports to keep startup fast ───────────────────────────────────────
_embedder = None
_llm = None
_faiss_service = None


def get_embedder():
    global _embedder
    if _embedder is None:
        provider = os.getenv("EMBEDDING_PROVIDER", "openai")
        if provider == "openai":
            from langchain_openai import OpenAIEmbeddings
            _embedder = OpenAIEmbeddings(model="text-embedding-3-small")
        else:
            from langchain_google_genai import GoogleGenerativeAIEmbeddings
            _embedder = GoogleGenerativeAIEmbeddings(model="models/embedding-001")
    return _embedder


def get_llm():
    global _llm
    if _llm is None:
        provider = os.getenv("LLM_PROVIDER", "openai")
        if provider == "openai":
            from langchain_openai import ChatOpenAI
            _llm = ChatOpenAI(model="gpt-4o", temperature=0.2)
        else:
            from langchain_google_genai import ChatGoogleGenerativeAI
            _llm = ChatGoogleGenerativeAI(model="gemini-1.5-pro", temperature=0.2)
    return _llm


def get_faiss_service():
    global _faiss_service
    if _faiss_service is None:
        from faiss_service import FaissService
        _faiss_service = FaissService(
            index_path=os.getenv("FAISS_INDEX_PATH", "./faiss_index"),
            embedder=get_embedder()
        )
    return _faiss_service


# ─── Routes ──────────────────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


@app.route("/extract-skills", methods=["POST"])
def extract_skills():
    data = request.json
    text = data.get("text", "")
    if not text:
        return jsonify({"skills": []})

    from langchain_chains import extract_skills_chain
    skills = extract_skills_chain(get_llm(), text)
    return jsonify({"skills": skills})


@app.route("/extract-structured", methods=["POST"])
def extract_structured():
    data = request.json
    text = data.get("text", "")
    if not text:
        return jsonify({})

    from langchain_chains import extract_structured_chain
    result = extract_structured_chain(get_llm(), text)
    return jsonify(result)


@app.route("/index-candidate", methods=["POST"])
def index_candidate():
    data = request.json
    candidate_id = int(data["candidate_id"])
    text = data.get("text", "")
    if not text:
        return jsonify({"error": "No text provided"}), 400

    get_faiss_service().add_candidate(candidate_id, text)
    return jsonify({"status": "indexed", "candidate_id": candidate_id})


@app.route("/search-candidates", methods=["POST"])
def search_candidates():
    data = request.json
    job_description = data.get("job_description", "")
    top_k = int(data.get("top_k", 20))

    if not job_description:
        return jsonify({"results": []})

    results = get_faiss_service().search(job_description, top_k)
    return jsonify({"results": results})


@app.route("/similarity", methods=["POST"])
def similarity():
    data = request.json
    text1 = data.get("text1", "")
    text2 = data.get("text2", "")

    embedder = get_embedder()
    e1 = np.array(embedder.embed_query(text1))
    e2 = np.array(embedder.embed_query(text2))

    cos_sim = float(np.dot(e1, e2) / (np.linalg.norm(e1) * np.linalg.norm(e2) + 1e-9))
    return jsonify({"score": max(0.0, cos_sim)})


@app.route("/generate-questions", methods=["POST"])
def generate_questions():
    data = request.json
    resume_text = data.get("resume_text", "")
    job_description = data.get("job_description", "")
    candidate_name = data.get("candidate_name", "Candidate")
    count = int(data.get("count", 10))

    from langchain_chains import generate_interview_questions_chain
    questions = generate_interview_questions_chain(
        get_llm(), resume_text, job_description, candidate_name, count
    )
    return jsonify({"questions": questions})


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=False)
