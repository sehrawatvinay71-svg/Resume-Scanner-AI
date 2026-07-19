from fastapi import FastAPI, File, Form, UploadFile
from fastapi import HTTPException
from io import BytesIO
import re
import json
from pathlib import Path
import unicodedata
from html import unescape
import fitz
from docx import Document
import spacy
import torch
from sentence_transformers import CrossEncoder
from openai import AsyncOpenAI
from dotenv import load_dotenv
import os
import json
from spacy.matcher import PhraseMatcher
from spacy.tokens import Span
from spacy.util import filter_spans

MODEL_PATH = Path(__file__).resolve().parent/ "models" / "resume_match_cross_encoder_model"
match_model = CrossEncoder(str(MODEL_PATH), activation_fn=torch.nn.Sigmoid(),device="cpu")

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
groq_client = AsyncOpenAI(api_key=os.getenv("GROQ_API_KEY"), base_url="https://api.groq.com/openai/v1")
GROQ_SUGGESTION_MODEL = "openai/gpt-oss-20b"

app = FastAPI(title="Resume Feature Service", version = "1.0.0")

SECTION_KEYWORD_PATTERN = re.compile(r"\b(?:summary|profile|objective|experiences?|employments?|skills?|competenc(?:y|ies)|educations?|projects?|certifications?|qualifications?|achievements?|background|history)\b", re.IGNORECASE)
TECH_LABEL_PATTERN = re.compile(r"^(?:technologies?|tools?|skills?|tech stack)(?:\s*/\s*(?:technologies?|tools?|skills?))?\s*(?:used)?\s*:?\s*$", re.IGNORECASE)
SKILL_CATEGORY_LABEL_PATTERN = re.compile(r"^(?:programming languages?|frameworks?(?:\s*&\s*libraries)?|libraries|tools?(?:\s*&\s*platforms)?|platforms?|databases?|soft skills?|languages?|cloud(?:\s*&\s*devops)?|operating systems?|web technologies)\s*:?\s*$", re.IGNORECASE)

nlp = spacy.load("en_core_web_sm")
SKILLS_FILE = Path(__file__).parent/ "data" /  "skills.json"
with SKILLS_FILE.open("r", encoding="utf-8") as file:
    SKILL_ALIASES = json.load(file)

skill_matcher = PhraseMatcher(nlp.vocab, attr = "LOWER")

for canonical_skill, aliases in SKILL_ALIASES.items():
    patterns = [nlp.make_doc(name) for name in [canonical_skill, *aliases]]
    skill_matcher.add(canonical_skill,patterns)

def extract_skills(text: str)-> list[str]:
    document = nlp.make_doc(text)
    matches = skill_matcher(document)
    spans = [Span(document,start,end,label=match_id ) for match_id , start, end in matches]
    filtered_spans = filter_spans(spans)
    skills = {span.label_ for span in filtered_spans}
    return sorted(skills)

def extract_resume_skill_context(text:str)->str:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    collected_lines = []
    inside_skills_section = False
    capture_next_line = False
    for line in lines:
        letters = [character for character in line if character.isalpha()]
        uppercase_ratio = sum(character.isupper() for character in letters) / len(letters) if letters else 0
        is_major_section = uppercase_ratio >= 0.85 and len(line.split()) <= 8 and len(line) <= 100 and bool(SECTION_KEYWORD_PATTERN.search(line))
        if is_major_section:
            inside_skills_section = bool(re.search(r"\b(?:skills?|competenc(?:y|ies))\b", line, re.IGNORECASE))
            continue
        
        if TECH_LABEL_PATTERN.fullmatch(line):
            capture_next_line = True
            continue;

        if inside_skills_section and SKILL_CATEGORY_LABEL_PATTERN.fullmatch(line): continue
        if inside_skills_section or capture_next_line:
            collected_lines.append(line)
            capture_next_line = False
    
    return "\n".join(collected_lines)

@app.get("/health")
def health():
    return {"status":"ok"}

def extract_pdf_text(file_bytes: bytes) -> str:
    with fitz.open(stream=file_bytes, filetype="pdf") as document:
        return "\n".join(page.get_text("text") for page in document)

def extract_docx_text(file_bytes:bytes) -> str:
    document = Document(BytesIO(file_bytes))
    text_parts = [paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()]
    for table in document.tables:
        for row in table.rows:
            row_text = " ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text: text_parts.append(row_text)
    
    return "\n".join(text_parts)

def clean_text(text:str)->str:
    text = unescape(text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = unicodedata.normalize("NFKC", text)
    text = text.replace("\x00"," ").replace("\ufffd"," ")
    text = re.sub(r"[ \t]+", " ",text)
    text = re.sub(r" *\n *","\n",text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()

def remove_resume_header(text: str) -> str:
    lines = text.splitlines()
    non_empty_lines_seen = 0

    for index, line in enumerate(lines):
        stripped_line = line.strip()

        if not stripped_line:
            continue

        non_empty_lines_seen += 1

        if non_empty_lines_seen > 20:
            break

        words = stripped_line.split()
        letters = [character for character in stripped_line if character.isalpha()]

        uppercase_ratio = (
            sum(character.isupper() for character in letters) / len(letters)
            if letters
            else 0
        )

        has_heading_shape = (
            1 <= len(words) <= 8
            and len(stripped_line) <= 100
            and uppercase_ratio >= 0.85
        )

        if has_heading_shape and SECTION_KEYWORD_PATTERN.search(stripped_line):
            return "\n".join(lines[index:]).strip()

    return text

def anonymise_text(text: str) -> str:
    text = remove_resume_header(text)

    text = re.sub(
        r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b",
        "[EMAIL_REMOVED]",
        text,
    )

    text = re.sub(
        r"(?i)\b(?:(?:https?://|www\.)\S+|(?:linkedin\.com|github\.com)/\S+)",
        "[URL_REMOVED]",
        text,
    )

    text = re.sub(
        r"(?<!\w)\+?\d(?:[\d \t().-]{6,}\d)(?!\w)",
        lambda match: (
            "[PHONE_REMOVED]"
            if 10 <= sum(character.isdigit() for character in match.group()) <= 15
            else match.group()
        ),
        text,
    )

    text = re.sub(
        r"(?i)\b(?:GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})\b",
        "[POSTCODE_REMOVED]",
        text,
    )

    text = re.sub(
        r"(?im)^\s*(?:flat|apartment|apt|unit|house)?\s*\d+[A-Za-z]?"
        r"(?:[ ,.-]+[A-Za-z]+){0,6}\s+"
        r"(?:street|st|road|rd|avenue|ave|lane|ln|drive|dr|close|court|way|boulevard|blvd)"
        r"\.?(?:[^\n]*)$",
        "[ADDRESS_REMOVED]",
        text,
    )
    return text.strip()

def build_match_inputs(resume_text:str, job_text:str, category: str, job_required_skills:list[str],resume_skill_list:list[str]) -> tuple[str,str]:
    job_skills_text = ", ".join(job_required_skills)
    resume_skills_text = ", ".join(resume_skill_list)
    job_input = f"Job category: {category}\nRequired skills: {job_skills_text}\nJob description: {job_text}"
    resume_input = f"Resume skills: {resume_skills_text}\nResume text: {resume_text}"
    return job_input, resume_input

def predict_match_score(resume_text: str, job_text: str, category: str, job_required_skills: list[str], resume_skill_list: list[str]) -> float:
    job_input, resume_input = build_match_inputs(resume_text, job_text, category, job_required_skills, resume_skill_list)
    prediction = match_model.predict([(job_input, resume_input)], show_progress_bar=False)
    score = float(prediction[0]) * 100.0
    return round(max(0.0, min(100.0, score)), 2)


async def generate_suggestions(score: float, resume_text: str, job_text: str, category: str, job_required_skills: list[str], resume_skill_list: list[str]) -> dict:
    suggestion_input = {"score": score, "resume_text": resume_text, "job_description": job_text, "job_title": category, "job_required_skills": job_required_skills, "resume_skills": resume_skill_list}
    system_prompt = """You are a senior technical hiring manager and portfolio advisor. Analyse the provided resume against the target job. Treat the job_description as the primary source of truth; use job_required_skills only when a skill is clearly supported by the job description. Identify genuine gaps using evidence from resume_text and resume_skills. Do not summarise the candidate, repeat the resume, discuss the current score, give generic advice, invent experience, or guarantee a score increase. Return only valid JSON with exactly two top-level keys: skills_to_focus_on and projects_to_make_strong_impression. skills_to_focus_on must contain exactly 5 objects with skill, priority, why_needed, and how_to_demonstrate. Recommend only important technical skills that are missing or weakly demonstrated. projects_to_make_strong_impression must contain exactly 3 objects with title, goal, key_features, technology_stack, skills_proven, and why_it_impresses. Every project must be specifically relevant to the target job, demonstrate multiple important skill gaps, contain 4 to 6 concrete features, be realistic for a portfolio, and not repeat a project already present in the resume. Output JSON only, without Markdown or any additional text."""
    completion = await groq_client.chat.completions.create(model=GROQ_SUGGESTION_MODEL, messages=[{"role": "system", "content": system_prompt}, {"role": "user", "content": json.dumps(suggestion_input, ensure_ascii=False)}], response_format={"type": "json_object"}, max_completion_tokens=3000, reasoning_effort="low")
    response_content = completion.choices[0].message.content
    if not response_content: raise RuntimeError("Groq returned an empty suggestions response")
    return json.loads(response_content)

@app.post("/analyze/features")
async def analyze_features(resume: UploadFile = File(...), job_description: str = Form(..., alias="jobDescription"), category: str = Form(..., alias="jobTitle")):
    file_bytes = await resume.read()
    if resume.content_type == "application/pdf":
        resume_text = extract_pdf_text(file_bytes)
    else:
        resume_text = extract_docx_text(file_bytes)
    
    if not resume_text.strip(): raise HTTPException(status_code=422, detail="Resume text could not be extracted")
    if not job_description.strip(): raise HTTPException(status_code=400, detail="Job description is required")
    if not category.strip(): raise HTTPException(status_code=400, detail="job title is required")
    cleaned_resume_text = clean_text(resume_text)
    anonymised_resume_text = anonymise_text(cleaned_resume_text)
    cleaned_job_description = clean_text(job_description)
    cleaned_category = clean_text(category)
    resume_skill_context = extract_resume_skill_context(anonymised_resume_text)
    job_required_skills = extract_skills(cleaned_job_description)
    resume_skill_list = extract_skills(resume_skill_context)
    resume_required_mentions = set(extract_skills(anonymised_resume_text)) & set(job_required_skills)
    resume_skill_list = sorted(set(resume_skill_list) | resume_required_mentions)
    predicted_score = predict_match_score(
        resume_text=anonymised_resume_text,
        job_text=cleaned_job_description,
        category=cleaned_category,
        job_required_skills=job_required_skills,
        resume_skill_list=resume_skill_list,
    )
    suggestions = None  
    try:
        suggestions = await generate_suggestions(predicted_score, anonymised_resume_text, cleaned_job_description, cleaned_category, job_required_skills, resume_skill_list)
    except Exception as error:
        print(f"Groq suggestions error: {error}")
    job_required_skills = extract_skills(cleaned_job_description)
    model_input = {"resume_text": anonymised_resume_text, "job_text": cleaned_job_description, "category": cleaned_category, "job_required_skills": job_required_skills, "resume_skill_list": resume_skill_list}
    redaction_count = anonymised_resume_text.count("_REMOVED]")
    return {
        "status": "model_input_ready",
        "score": predicted_score,
        "suggestions": suggestions,
        "redactionCount": redaction_count,
        "model_input": model_input,
    }