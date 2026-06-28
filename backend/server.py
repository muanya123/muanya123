from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, Header, UploadFile, File, Query
from fastapi.responses import Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict
import uuid
import bcrypt
import jwt
import requests
import re
from datetime import datetime, timezone, timedelta

from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout,
    CheckoutSessionResponse,
    CheckoutStatusResponse,
    CheckoutSessionRequest,
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@example.com').lower()
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
APP_NAME = os.environ.get('APP_NAME', 'app')
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
MIME_TYPES = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "gif": "image/gif", "webp": "image/webp"}

storage_key = None


def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_LLM_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path, data, content_type):
    key = init_storage()
    resp = requests.put(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key, "Content-Type": content_type}, data=data, timeout=120)
    resp.raise_for_status()
    return resp.json()


def get_object(path):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


def hash_password(pw):
    return bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(pw, hashed):
    return bcrypt.checkpw(pw.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(email):
    payload = {"sub": email, "email": email, "type": "access", "exp": datetime.now(timezone.utc) + timedelta(days=7)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_admin(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    admin = await db.admins.find_one({"email": payload.get("email")})
    if not admin:
        raise HTTPException(status_code=401, detail="Admin not found")
    return {"email": admin["email"]}


def slugify(text):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or str(uuid.uuid4())[:8]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Models ----------
class Product(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    slug: str
    title: str
    subtitle: str
    description: str
    category: str
    price: float
    original_price: float
    image: str
    is_bundle: bool = False
    featured: bool = False
    rating: float = 5.0
    reviews: int = 20
    pages: int = 0
    file_type: str = "1 PDF"
    tags: List[str] = []
    inside: List[str] = []


class CartItem(BaseModel):
    slug: str
    quantity: int = 1


class CheckoutRequest(BaseModel):
    items: List[CartItem]
    origin_url: str
    email: Optional[str] = None


class NewsletterSignup(BaseModel):
    email: EmailStr


class ProductInput(BaseModel):
    slug: Optional[str] = None
    title: str
    subtitle: str = ""
    description: str = ""
    category: str
    price: float
    original_price: float = 0
    image: str = ""
    is_bundle: bool = False
    featured: bool = False
    pages: int = 0
    file_type: str = "1 PDF"
    tags: List[str] = []
    inside: List[str] = []


class AdminLogin(BaseModel):
    email: EmailStr
    password: str


# ---------- Catalog ----------
IMG = {
    "nb1": "https://images.unsplash.com/photo-1531346878377-a5be20888e57?crop=entropy&cs=srgb&fm=jpg&q=85&w=1080",
    "nb2": "https://images.unsplash.com/photo-1620275765334-4ed948bb4502?crop=entropy&cs=srgb&fm=jpg&q=85&w=1080",
    "nb3": "https://images.unsplash.com/photo-1612367980327-7454a7276aa7?crop=entropy&cs=srgb&fm=jpg&q=85&w=1080",
    "nb4": "https://images.unsplash.com/photo-1599008633840-052c7f756385?crop=entropy&cs=srgb&fm=jpg&q=85&w=1080",
    "j1": "https://images.unsplash.com/photo-1592271019270-7b1b1ffe3b22?crop=entropy&cs=srgb&fm=jpg&q=85&w=1080",
    "j2": "https://images.unsplash.com/photo-1531346618680-ab17d6dcd07c?crop=entropy&cs=srgb&fm=jpg&q=85&w=1080",
    "j3": "https://images.unsplash.com/photo-1568945721873-b249709fe8fb?crop=entropy&cs=srgb&fm=jpg&q=85&w=1080",
    "j4": "https://images.unsplash.com/photo-1654542645844-590f5b8c146a?crop=entropy&cs=srgb&fm=jpg&q=85&w=1080",
}

CATEGORIES = ["Bundles", "Anxiety & Depression", "CBT & DBT", "Trauma & EMDR", "Emotional Regulation", "ADHD & Neurodiversity", "Couples & Relationships", "Kids & Teens", "Addiction & Sobriety", "Grief & Loss", "Somatic Tools", "Flash Cards", "Cheat Sheets", "Workbooks", "Posters & Wall Art", "Exam Prep"]

CATALOG = [
    {"slug": "complete-practice-library", "title": "The Complete Practice Library", "subtitle": "Every resource in the shop, one download", "category": "Bundles", "price": 129.0, "original_price": 329.0, "image": IMG["nb3"], "is_bundle": True, "featured": True, "reviews": 412, "pages": 2400, "tags": ["8,000+ pages", "Lifetime access", "Best value"], "inside": ["The full CBT, DBT & ACT worksheet collections", "Every cheat sheet, workbook & flashcard set", "Kids, teen & adult resources", "Free lifetime updates as new tools are added"], "description": "The entire Success in Social Work catalogue in a single, organised download. Thousands of clinician-reviewed pages spanning every modality and population you work with, ready to print or share digitally with clients the moment you check out."},
    {"slug": "mega-therapy-worksheet-vault", "title": "Mega Therapy Worksheet Vault", "subtitle": "300+ go-to worksheets for daily practice", "category": "Bundles", "price": 39.0, "original_price": 99.0, "image": IMG["nb1"], "is_bundle": True, "featured": True, "reviews": 286, "pages": 900, "tags": ["300+ worksheets", "CBT \u00b7 DBT \u00b7 Trauma"], "inside": ["Anxiety, depression & mood worksheets", "Trauma, PTSD & safety-planning tools", "CBT & DBT skill-building exercises", "Couples, family & communication handouts"], "description": "A deep, ready-to-use library covering the presentations you see most. Each worksheet is grounded in evidence-based frameworks and designed so clients can complete them between sessions without confusion."},
    {"slug": "teen-kids-therapy-collection", "title": "Teen & Kids Therapy Collection", "subtitle": "Engaging, age-appropriate tools", "category": "Kids & Teens", "price": 39.0, "original_price": 99.0, "image": IMG["j2"], "is_bundle": True, "featured": True, "reviews": 198, "pages": 650, "tags": ["Ages 5\u201317", "SEL \u00b7 ADHD \u00b7 Autism"], "inside": ["Emotion regulation & zones-of-regulation tools", "Social-skills scenario cards & role-plays", "Self-esteem & confidence activities", "Calming and sensory-support visuals"], "description": "Warm, visual, and easy to follow, a complete set of activities that hold a young client's attention while teaching the skills that matter. Perfect for school counsellors, paediatric therapists and parents."},
    {"slug": "cbt-trauma-toolkit", "title": "CBT for Trauma Toolkit", "subtitle": "Polyvagal, EMDR-aligned & grounding tools", "category": "Trauma & EMDR", "price": 11.0, "original_price": 29.0, "image": IMG["j3"], "is_bundle": True, "featured": False, "reviews": 143, "pages": 120, "tags": ["Window of tolerance", "Safety planning"], "inside": ["Window-of-tolerance & nervous-system maps", "Inner-critic & cognitive-restructuring sheets", "Grounding & resourcing scripts", "Safety-plan and stabilisation templates"], "description": "A focused toolkit for trauma-informed work, blending CBT structure with polyvagal and EMDR-aligned stabilisation. Built to help clients feel safe before they go deep."},
    {"slug": "emotional-regulation-cheat-sheet", "title": "Emotional Regulation Cheat Sheet", "subtitle": "Self-regulation at a glance", "category": "Cheat Sheets", "price": 4.9, "original_price": 9.9, "image": IMG["nb2"], "reviews": 96, "pages": 4, "tags": ["Printable PDF", "Poster + handout"], "inside": ["One-page regulation reference poster", "Client-friendly coping menu", "Therapist quick-prompt guide"], "description": "A beautifully condensed reference your clients will actually keep on the fridge. Translates the science of emotional regulation into plain, usable steps."},
    {"slug": "anxiety-coping-skills-cheat-sheet", "title": "Anxiety Coping Skills Cheat Sheet", "subtitle": "Psychoeducation for counsellors & clients", "category": "Cheat Sheets", "price": 4.9, "original_price": 9.9, "image": IMG["j4"], "reviews": 121, "pages": 5, "tags": ["Printable PDF", "Psychoeducation"], "inside": ["Fight/flight/freeze explainer", "Grounding & breathing techniques", "Thought-reframing prompts"], "description": "Give anxious clients a calm, clear map of what's happening in their body and exactly what to do about it. Ideal as a session handout or take-home."},
    {"slug": "attachment-styles-cheat-sheet", "title": "Attachment Styles Cheat Sheet", "subtitle": "Anxious, avoidant & secure, decoded", "category": "Cheat Sheets", "price": 5.9, "original_price": 11.9, "image": IMG["nb4"], "reviews": 88, "pages": 6, "tags": ["Couples work", "Adult attachment"], "inside": ["Four-style comparison chart", "Triggers & needs by style", "Couples conversation prompts"], "description": "A clinician-grade reference that makes attachment theory click for clients in minutes. Especially powerful in couples and individual relational work."},
    {"slug": "nervous-system-regulation-cheat-sheet", "title": "Nervous System Regulation Cheat Sheet", "subtitle": "Somatic & vagus-nerve exercises", "category": "Cheat Sheets", "price": 4.9, "original_price": 9.9, "image": IMG["j1"], "reviews": 74, "pages": 4, "tags": ["Somatic", "Polyvagal"], "inside": ["Vagus-nerve reset exercises", "Body-based grounding sequence", "Daily regulation routine"], "description": "Bring the body into the room. Simple, evidence-informed somatic exercises clients can use the moment dysregulation hits."},
    {"slug": "dbt-skills-workbook", "title": "DBT Skills Workbook", "subtitle": "Mindfulness to distress tolerance", "category": "Workbooks", "price": 8.9, "original_price": 19.9, "image": IMG["j3"], "reviews": 156, "pages": 60, "tags": ["4 DBT modules", "Fillable"], "inside": ["Mindfulness practices", "Distress-tolerance skills (TIPP, ACCEPTS)", "Emotion-regulation worksheets", "Interpersonal-effectiveness (DEAR MAN)"], "description": "A structured, four-module DBT workbook your clients can work through skill by skill. Clear instructions, real examples, and space to practise."},
    {"slug": "highly-sensitive-person-workbook", "title": "Highly Sensitive Person Workbook", "subtitle": "Coping skills for HSPs", "category": "Workbooks", "price": 7.9, "original_price": 16.9, "image": IMG["nb1"], "reviews": 67, "pages": 40, "tags": ["Sensory overload", "Self-compassion"], "inside": ["HSP self-assessment", "Sensory-overload coping plan", "Boundary & energy-management tools"], "description": "Validating, practical support for highly sensitive clients, reframing sensitivity as a strength while teaching real strategies for overwhelm."},
    {"slug": "perfectionism-worksheet-bundle", "title": "Perfectionism Worksheet Bundle", "subtitle": "Break the perfectionist cycle", "category": "Workbooks", "price": 12.9, "original_price": 29.9, "image": IMG["nb3"], "reviews": 81, "pages": 35, "tags": ["CBT", "Self-assessment"], "inside": ["Perfectionism self-assessment quiz", "Cycle-mapping worksheet", "Self-compassion & reframing exercises"], "description": "Help clients loosen the grip of all-or-nothing thinking with a focused CBT bundle that names the pattern and offers a kinder way forward."},
    {"slug": "lcsw-aswb-exam-study-guide", "title": "LCSW / ASWB Exam Study Guide", "subtitle": "Pass with confidence", "category": "Exam Prep", "price": 21.9, "original_price": 54.9, "image": IMG["nb2"], "featured": True, "reviews": 203, "pages": 180, "tags": ["Mock exam", "Detailed notes"], "inside": ["Comprehensive content notes", "High-yield concept summaries", "Full-length mock exam + answers", "Test-day strategy guide"], "description": "Everything you need to walk into the ASWB exam prepared. Built by a clinician who has mentored hundreds of social workers to licensure."},
    {"slug": "rewire-attachment-style-workbook", "title": "Rewire Your Attachment Style Workbook", "subtitle": "From insecure to earned-secure", "category": "Workbooks", "price": 14.9, "original_price": 34.9, "image": IMG["j2"], "reviews": 59, "pages": 48, "tags": ["Attachment quiz", "Couples"], "inside": ["Attachment-style quiz", "Trigger-mapping exercises", "Earned-security practices", "Relationship-needs worksheets"], "description": "A guided journey for clients ready to understand and reshape how they connect. Reflective prompts paired with concrete relational skills."},
    {"slug": "social-skills-scenario-cards", "title": "Social Skills Scenario Cards", "subtitle": "120 SEL prompts for kids", "category": "Kids & Teens", "price": 8.9, "original_price": 19.9, "image": IMG["j4"], "reviews": 64, "pages": 30, "tags": ["120 cards", "Autism \u00b7 ADHD"], "inside": ["120 real-life social scenarios", "Conflict-resolution prompts", "Problem-solving discussion cards"], "description": "Turn social-skills practice into a game. Print-and-cut cards that spark conversation about friendship, conflict and emotions."},
    {"slug": "emdr-therapist-toolkit", "title": "EMDR Therapist Toolkit", "subtitle": "Resourcing, interweaves & scripts", "category": "Trauma & EMDR", "price": 11.9, "original_price": 27.9, "image": IMG["nb4"], "reviews": 72, "pages": 50, "tags": ["Scripts", "Resourcing"], "inside": ["Resourcing & containment scripts", "Cognitive-interweave prompts", "Session-planning templates"], "description": "Practical scaffolding for EMDR clinicians, ready-to-use scripts and prompts that keep reprocessing safe and on track."},
    {"slug": "therapist-one-liners-cheat-sheet", "title": "Therapist One-Liners Cheat Sheet", "subtitle": "The right words, ready", "category": "Cheat Sheets", "price": 7.9, "original_price": 15.9, "image": IMG["j1"], "reviews": 110, "pages": 8, "tags": ["Reflection prompts", "Counsellor tools"], "inside": ["Validating reflections by theme", "Powerful open questions", "Reframes & grounding phrases"], "description": "A pocket bank of therapeutic phrasing for those moments you want exactly the right words. Loved by new and seasoned clinicians alike."},
    {"slug": "dbt-skills-mega-bundle", "title": "DBT Skills Mega Bundle", "subtitle": "Every DBT module, fully covered", "category": "Bundles", "price": 34.0, "original_price": 89.0, "image": IMG["j3"], "is_bundle": True, "featured": True, "reviews": 174, "pages": 320, "tags": ["4 modules", "100+ worksheets"], "inside": ["Mindfulness & wise-mind practices", "Distress tolerance (TIPP, ACCEPTS, IMPROVE)", "Emotion regulation worksheets", "Interpersonal effectiveness (DEAR MAN, GIVE)"], "description": "The complete DBT teaching toolkit in one organised download, every skill, handout and practice sheet you need to run a full curriculum with individuals or groups."},
    {"slug": "emdr-therapy-bundle", "title": "EMDR Therapy Bundle", "subtitle": "Prep, resourcing & reprocessing", "category": "Trauma & EMDR", "price": 24.0, "original_price": 59.0, "image": IMG["nb4"], "is_bundle": True, "reviews": 96, "pages": 160, "tags": ["8-phase aligned", "Scripts included"], "inside": ["Client prep & psychoeducation handouts", "Resourcing & containment scripts", "Target-mapping & float-back templates", "Cognitive-interweave prompt library"], "description": "A trauma-informed EMDR companion that walks with you through all eight phases, safe, structured and ready to use in your next session."},
    {"slug": "couples-therapy-resource-bundle", "title": "Couples Therapy Resource Bundle", "subtitle": "Connection, conflict & communication", "category": "Couples & Relationships", "price": 19.0, "original_price": 45.0, "image": IMG["j2"], "is_bundle": True, "reviews": 71, "pages": 140, "tags": ["Gottman-informed", "Attachment"], "inside": ["Communication & active-listening tools", "Conflict de-escalation worksheets", "Love-languages & needs mapping", "Couple check-in & date-planning sheets"], "description": "Everything you need for relational work, from first session to repair. Warm, practical worksheets couples can complete together between sessions."},
    {"slug": "emotional-regulation-bundle", "title": "Emotional Regulation Bundle", "subtitle": "Name it, tame it, reframe it", "category": "Emotional Regulation", "price": 14.0, "original_price": 34.0, "image": IMG["nb2"], "is_bundle": True, "reviews": 88, "pages": 110, "tags": ["All ages", "Window of tolerance"], "inside": ["Feelings wheels & emotion charts", "Coping-skills menus & plans", "Window-of-tolerance worksheets", "Calm-down & grounding routines"], "description": "A versatile regulation kit for every age and setting, ideal for clinicians, classrooms and parents helping someone find their calm."},
    {"slug": "autism-kids-mega-bundle", "title": "Autism & Kids Mega Bundle", "subtitle": "Visual, sensory & SEL support", "category": "Kids & Teens", "price": 24.0, "original_price": 59.0, "image": IMG["j4"], "is_bundle": True, "reviews": 64, "pages": 200, "tags": ["Visual supports", "SEL"], "inside": ["Visual schedules & routine cards", "Emotion & zones-of-regulation visuals", "Social stories & scripts", "Sensory-regulation & calm-corner tools"], "description": "Gentle, colourful supports designed for neurodivergent kids, a go-to set for therapists, special educators and parents alike."},
    {"slug": "anxiety-cbt-workbook", "title": "Anxiety CBT Workbook", "subtitle": "Calm the worry cycle", "category": "Anxiety & Depression", "price": 8.9, "original_price": 19.9, "image": IMG["nb1"], "reviews": 132, "pages": 45, "tags": ["CBT", "Thought records"], "inside": ["Worry-cycle psychoeducation", "Thought-record & reframing sheets", "Exposure-ladder planner", "Relaxation & breathing scripts"], "description": "A structured CBT workbook that helps anxious clients understand their patterns and build practical, lasting coping skills."},
    {"slug": "depression-coping-skills-workbook", "title": "Depression Coping Skills Workbook", "subtitle": "Small steps, real momentum", "category": "Anxiety & Depression", "price": 8.9, "original_price": 19.9, "image": IMG["j1"], "reviews": 97, "pages": 42, "tags": ["Behavioural activation", "Mood tracking"], "inside": ["Behavioural-activation planner", "Mood & energy trackers", "Negative-thought challenge sheets", "Values & motivation worksheets"], "description": "Compassionate, actionable tools that help clients move from stuck to small wins, built on behavioural activation and CBT."},
    {"slug": "adult-adhd-therapy-workbook", "title": "Adult ADHD Therapy Workbook", "subtitle": "Focus, structure & self-kindness", "category": "ADHD & Neurodiversity", "price": 9.9, "original_price": 22.9, "image": IMG["nb3"], "reviews": 78, "pages": 50, "tags": ["Executive function", "Planning"], "inside": ["Executive-function self-assessment", "Task-breakdown & planning templates", "Routine & habit builders", "Self-compassion & reframing exercises"], "description": "Practical scaffolding for adults with ADHD, tools that work with the ADHD brain, not against it, for therapists and self-guided use."},
    {"slug": "zones-of-regulation-poster-set", "title": "Zones of Regulation Poster Set", "subtitle": "Bright, classroom-ready visuals", "category": "Posters & Wall Art", "price": 6.9, "original_price": 14.9, "image": IMG["j2"], "reviews": 54, "pages": 10, "tags": ["Printable", "Classroom"], "inside": ["Four-zone reference posters", "Check-in chart", "Coping-tool visuals"], "description": "Calm, colourful posters that make emotion regulation visible, perfect for therapy rooms, classrooms and calm corners at home."},
    {"slug": "therapy-posters-collection", "title": "Therapy Posters Collection, 28 Prints", "subtitle": "Warm, on-brand wall art", "category": "Posters & Wall Art", "price": 12.9, "original_price": 29.9, "image": IMG["nb2"], "reviews": 61, "pages": 28, "tags": ["28 designs", "Print at any size"], "inside": ["Coping-skills & grounding posters", "Affirmation & values prints", "Feelings & zones visuals", "Office & waiting-room art"], "description": "A curated set of beautiful, calming prints to make any space feel safe and supportive. Print at home or at a local studio."},
    {"slug": "anger-management-worksheets", "title": "Anger Management Worksheets", "subtitle": "From reaction to response", "category": "Emotional Regulation", "price": 6.9, "original_price": 15.9, "image": IMG["nb4"], "reviews": 73, "pages": 30, "tags": ["Teens & adults", "Triggers"], "inside": ["Anger-iceberg & trigger maps", "Cooling-down strategy menu", "Assertive-communication scripts"], "description": "Clear, practical worksheets that help clients understand anger and choose a calmer, more effective response."},
    {"slug": "grief-and-loss-workbook", "title": "Grief & Loss Workbook", "subtitle": "Gentle support through loss", "category": "Workbooks", "price": 8.9, "original_price": 19.9, "image": IMG["j3"], "reviews": 69, "pages": 40, "tags": ["Grief", "Self-compassion"], "inside": ["Stages & models of grief explained", "Memory & legacy exercises", "Coping & self-care planning", "Letter-writing & reflection prompts"], "description": "A tender, validating workbook that holds space for grief while offering gentle, concrete ways to move through it."},
    {"slug": "100-therapy-questions-cheat-sheet", "title": "100 Therapy Questions Cheat Sheet", "subtitle": "Open questions for any session", "category": "Cheat Sheets", "price": 5.9, "original_price": 11.9, "image": IMG["j1"], "reviews": 119, "pages": 6, "tags": ["By theme", "Quick reference"], "inside": ["100 open questions sorted by theme", "Session-opening & closing prompts", "Deepening & reflection questions"], "description": "Never lose momentum in session. A go-to bank of powerful, open questions organised by theme and stage of work."},
    {"slug": "bpd-dbt-workbook", "title": "Borderline Personality (BPD) Workbook", "subtitle": "DBT-based coping skills", "category": "CBT & DBT", "price": 8.23, "original_price": 19.9, "image": IMG["j3"], "reviews": 64, "pages": 48, "tags": ["DBT", "Emotion regulation"], "inside": ["Understanding BPD psychoeducation", "Distress-tolerance & regulation skills", "Relationship & boundary tools"], "description": "A compassionate, DBT-informed workbook supporting adults with BPD to build emotion-regulation and coping skills."},
    {"slug": "cptsd-trauma-workbook", "title": "C-PTSD Trauma Workbook", "subtitle": "Healing from complex trauma", "category": "Trauma & EMDR", "price": 8.23, "original_price": 19.9, "image": IMG["nb4"], "reviews": 81, "pages": 52, "tags": ["Complex PTSD", "Stabilisation"], "inside": ["Safety & stabilisation tools", "Trauma psychoeducation", "Processing & integration worksheets"], "description": "Trauma-informed worksheets for healing childhood and complex trauma, safely and at the client's pace."},
    {"slug": "ifs-parts-work-bundle", "title": "Internal Family Systems (IFS) Bundle", "subtitle": "Parts-work made practical", "category": "Bundles", "price": 18.0, "original_price": 45.0, "image": IMG["nb2"], "is_bundle": True, "reviews": 58, "pages": 120, "tags": ["IFS", "Parts work"], "inside": ["IFS cheat sheets & maps", "Parts-identification worksheets", "Self-led dialogue prompts"], "description": "Make IFS click for clients with clear cheat sheets and parts-work exercises for trauma, anxiety and self-leadership."},
    {"slug": "addiction-recovery-toolkit", "title": "CBT for Addiction Recovery Toolkit", "subtitle": "Relapse prevention & coping", "category": "Addiction & Sobriety", "price": 8.23, "original_price": 19.9, "image": IMG["nb1"], "reviews": 47, "pages": 40, "tags": ["Sobriety", "Relapse prevention"], "inside": ["Relapse-prevention plan", "Trigger & craving worksheets", "Coping-skills & values tools"], "description": "A practical CBT toolkit for substance-use counselling and adults in recovery, from early sobriety onward."},
    {"slug": "grief-and-loss-bundle", "title": "Grief & Loss Therapy Bundle", "subtitle": "Gentle support through loss", "category": "Grief & Loss", "price": 14.0, "original_price": 34.0, "image": IMG["j2"], "is_bundle": True, "reviews": 52, "pages": 90, "tags": ["All ages", "Memory work"], "inside": ["Models-of-grief psychoeducation", "Memory & legacy exercises", "Coping & self-care planning"], "description": "A tender, validating collection for grief work with adults, teens and children."},
    {"slug": "somatic-therapy-tools", "title": "Somatic Therapy Tools Pack", "subtitle": "Body-based regulation", "category": "Somatic Tools", "price": 9.9, "original_price": 22.9, "image": IMG["j3"], "reviews": 44, "pages": 35, "tags": ["Polyvagal", "Grounding"], "inside": ["Body-mapping worksheets", "Grounding & breathing sequences", "Window-of-tolerance tools"], "description": "Bring the body into the room with practical, polyvagal-informed somatic exercises."},
    {"slug": "kids-feelings-flashcards", "title": "Kids Feelings Flashcards", "subtitle": "Calm-corner emotion cards", "category": "Flash Cards", "price": 6.64, "original_price": 14.9, "image": IMG["j4"], "reviews": 73, "pages": 40, "tags": ["SEL", "Calm corner"], "inside": ["Printable feelings flashcards", "Zones-of-regulation visuals", "Coping-strategy cards"], "description": "Bright, friendly flashcards that help kids name and manage big feelings at school or home."},
    {"slug": "self-compassion-journal", "title": "Self-Compassion Journal", "subtitle": "Kinder inner dialogue", "category": "Workbooks", "price": 8.31, "original_price": 19.9, "image": IMG["nb3"], "reviews": 86, "pages": 44, "tags": ["Self-care", "Affirmations"], "inside": ["Daily self-compassion prompts", "Inner-critic reframing", "Affirmations & reflections"], "description": "A guided journal that helps clients (and you) replace harsh self-talk with steady self-kindness."},
    {"slug": "people-pleasing-workbook", "title": "People-Pleasing & Boundaries Workbook", "subtitle": "Assertiveness without guilt", "category": "Workbooks", "price": 8.11, "original_price": 19.9, "image": IMG["nb1"], "reviews": 69, "pages": 40, "tags": ["Boundaries", "Assertiveness"], "inside": ["People-pleasing self-assessment", "Boundary-setting scripts", "Assertive-communication tools"], "description": "Help clients break the people-pleasing cycle and build confident, healthy boundaries."},
    {"slug": "socratic-questions-cheat-sheet", "title": "Socratic Questions Cheat Sheet", "subtitle": "Guided discovery in session", "category": "Cheat Sheets", "price": 5.9, "original_price": 11.9, "image": IMG["j1"], "reviews": 91, "pages": 6, "tags": ["CBT", "Therapist tool"], "inside": ["Socratic questioning framework", "Question banks by goal", "Cognitive-restructuring prompts"], "description": "A clinician's quick reference for guided discovery and gently challenging unhelpful beliefs."},
    {"slug": "smart-goals-treatment-planning", "title": "SMART Goals & Treatment Planning", "subtitle": "250+ ready treatment goals", "category": "Cheat Sheets", "price": 8.31, "original_price": 19.9, "image": IMG["nb2"], "reviews": 77, "pages": 30, "tags": ["Documentation", "250+ goals"], "inside": ["250+ SMART treatment goals", "Objectives by presenting problem", "Documentation templates"], "description": "Cut your paperwork time with a library of ready-to-adapt SMART goals and clinical documentation tools."},
    {"slug": "feelings-poster-set", "title": "Feelings & Calm-Corner Poster Set", "subtitle": "Warm classroom visuals", "category": "Posters & Wall Art", "price": 6.64, "original_price": 14.9, "image": IMG["j2"], "reviews": 49, "pages": 12, "tags": ["SEL", "Printable"], "inside": ["Feelings-wheel poster", "Calm-down strategy visuals", "Affirmation prints"], "description": "Calming, colourful posters for therapy rooms, classrooms and calm corners."},
    {"slug": "teen-life-skills-workbook", "title": "Teen Life Skills Workbook | 78-Page Digital Download", "subtitle": "Essential life skills for teens to thrive", "category": "Kids & Teens", "price": 9.9, "original_price": 24.9, "image": IMG["j4"], "featured": True, "pages": 78, "file_type": "1 PDF", "tags": ["78 pages", "Life skills", "Teens", "DBT"], "inside": ["Communication: express thoughts, emotions and needs effectively", "Executive functioning: planning, organisation and time management", "Basic needs: health, nutrition, household tasks and personal safety", "Practical life skills: transportation, budgeting and career readiness", "Personal growth and well-being: stress management, self-care and leisure habits", "Independence and advocacy: citizenship, legal rights, self-advocacy and decision-making"], "description": "Empower teens with the essential life skills they need to thrive! Created by a Licensed Clinical Social Worker, this 78-page digital workbook is designed to help teens build confidence, independence, and the ability to navigate daily responsibilities.\n\nWho is this for?\nPerfect for therapists, school counsellors, teachers, educators, and parents looking for an engaging, structured resource to help teens develop real-world skills. Whether you are using it for individual learning, therapy sessions, or classroom activities, this workbook provides practical tools to support lifelong success.\n\nGive teens the skills they need to feel confident and prepared for the future!"},
]


SITE_BANNER = "https://static.prod-images.emergentagent.com/jobs/a60d81ad-c0da-457a-a33f-7ec0130789c3/images/bd5cf7107007804ad2a1483e48bdde84ef0185f8f2233330fa61b5506c10ea74.png"
FOUNDER_PHOTO = "https://customer-assets.emergentagent.com/job_success-social-work/artifacts/xmakm44f_IMG_7056.png"
HERO_PHOTO = "https://images.unsplash.com/photo-1612367980327-7454a7276aa7?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"

CONTENT_DEFAULTS = {
    "id": "site",
    "banner_enabled": True,
    "banner_image": SITE_BANNER,
    "banner_text": "Therapy & Wellbeing Resources for Everyone",
    "hero_title": "Therapy resources that feel as good as they work.",
    "hero_subtitle": "Evidence-based worksheets, workbooks and flashcards for parents, coaches, therapists, counsellors, social workers and teachers. Download instantly and put them to work in everyday practice.",
    "hero_image": HERO_PHOTO,
    "about_title": "Hi, I'm Ellena.",
    "about_intro": "I'm Ellena, a mental health professional who cares deeply about making everyday support feel calmer and more doable, for the people who give so much to others and for those quietly doing the work themselves.",
    "about_help": "These resources are here to make your life easier. Whether you are guiding a client, supporting a student, or helping your own family, you'll find clear, ready-to-use tools you can download in seconds and put to work straight away. No prep, no guesswork, just practical support when you need it.",
    "founder_image": FOUNDER_PHOTO,
    "shop_title": "Shop all resources",
    "shop_subtitle": "Clinician-crafted, instantly downloadable tools for every modality and population you support.",
    "bundles_title": "Save big with bundles",
    "bundles_subtitle": "Stock your whole practice in one download. Each bundle is curated by modality and population, at up to 70% off individual prices.",
    "cart_title": "Your cart",
}


class ContentInput(BaseModel):
    banner_enabled: Optional[bool] = None
    banner_image: Optional[str] = None
    banner_text: Optional[str] = None
    hero_title: Optional[str] = None
    hero_subtitle: Optional[str] = None
    hero_image: Optional[str] = None
    about_title: Optional[str] = None
    about_intro: Optional[str] = None
    about_help: Optional[str] = None
    founder_image: Optional[str] = None
    shop_title: Optional[str] = None
    shop_subtitle: Optional[str] = None
    bundles_title: Optional[str] = None
    bundles_subtitle: Optional[str] = None
    cart_title: Optional[str] = None


async def seed_content():
    existing = await db.site_content.find_one({"id": "site"})
    if not existing:
        await db.site_content.insert_one(dict(CONTENT_DEFAULTS))
    else:
        merged = {k: v for k, v in CONTENT_DEFAULTS.items() if k not in existing}
        if merged:
            await db.site_content.update_one({"id": "site"}, {"$set": merged})


async def seed_products():
    count = await db.products.count_documents({})
    if count == 0:
        docs = []
        for p in CATALOG:
            doc = Product(**p).model_dump()
            doc["rating"] = 5.0
            doc["reviews"] = 20
            docs.append(doc)
        await db.products.insert_many(docs)
        logger.info(f"Seeded {len(docs)} products")


async def seed_admin():
    existing = await db.admins.find_one({"email": ADMIN_EMAIL})
    if not existing:
        await db.admins.insert_one({"email": ADMIN_EMAIL, "password_hash": hash_password(ADMIN_PASSWORD), "created_at": datetime.now(timezone.utc).isoformat()})
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.admins.update_one({"email": ADMIN_EMAIL}, {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}})


@app.on_event("startup")
async def on_startup():
    await seed_products()
    await seed_admin()
    await seed_content()
    try:
        init_storage()
        logger.info("Storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "Success in Social Work API"}


@api_router.get("/categories")
async def get_categories():
    return CATEGORIES


@api_router.get("/products", response_model=List[Product])
async def get_products(category: Optional[str] = None, search: Optional[str] = None, featured: Optional[bool] = None):
    query: Dict = {}
    if category and category != "All":
        query["category"] = category
    if featured is not None:
        query["featured"] = featured
    if search:
        query["title"] = {"$regex": search, "$options": "i"}
    products = await db.products.find(query, {"_id": 0}).to_list(200)
    return products


@api_router.get("/products/{slug}", response_model=Product)
async def get_product(slug: str):
    product = await db.products.find_one({"slug": slug}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@api_router.post("/newsletter")
async def newsletter(signup: NewsletterSignup):
    existing = await db.newsletter.find_one({"email": signup.email})
    if not existing:
        await db.newsletter.insert_one({
            "id": str(uuid.uuid4()),
            "email": signup.email,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    return {"success": True, "message": "You're in! Check your inbox for your free resource."}


@api_router.post("/checkout/session")
async def create_checkout(req: CheckoutRequest, request: Request):
    if not req.items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    slugs = [i.slug for i in req.items]
    products = await db.products.find({"slug": {"$in": slugs}}, {"_id": 0}).to_list(200)
    price_map = {p["slug"]: p for p in products}

    amount = 0.0
    item_titles = []
    for item in req.items:
        prod = price_map.get(item.slug)
        if not prod:
            raise HTTPException(status_code=400, detail=f"Invalid product: {item.slug}")
        qty = max(1, item.quantity)
        amount += float(prod["price"]) * qty
        item_titles.append(f"{prod['title']} x{qty}")

    amount = round(amount, 2)

    host_url = req.origin_url.rstrip("/")
    success_url = f"{host_url}/checkout/return?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{host_url}/cart"

    webhook_url = f"{str(request.base_url).rstrip('/')}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)

    metadata = {
        "email": req.email or "guest",
        "items": ", ".join(item_titles)[:480],
        "source": "web_checkout",
    }
    checkout_request = CheckoutSessionRequest(
        amount=amount,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata=metadata,
    )
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)

    await db.payment_transactions.insert_one({
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "amount": amount,
        "currency": "usd",
        "email": req.email or "guest",
        "items": [i.model_dump() for i in req.items],
        "metadata": metadata,
        "payment_status": "initiated",
        "status": "open",
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    return {"url": session.url, "session_id": session.session_id}


@api_router.get("/checkout/status/{session_id}")
async def checkout_status(session_id: str):
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
    status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)

    txn = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if txn and txn.get("payment_status") != "paid":
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"payment_status": status.payment_status, "status": status.status,
                      "updated_at": datetime.now(timezone.utc).isoformat()}},
        )

    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency,
    }


@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get("Stripe-Signature")
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, sig)
        await db.payment_transactions.update_one(
            {"session_id": webhook_response.session_id},
            {"$set": {"payment_status": webhook_response.payment_status,
                      "updated_at": datetime.now(timezone.utc).isoformat()}},
        )
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        raise HTTPException(status_code=400, detail="Webhook error")
    return {"received": True}


@api_router.get("/content")
async def get_content():
    doc = await db.site_content.find_one({"id": "site"}, {"_id": 0})
    return doc or CONTENT_DEFAULTS


@api_router.put("/admin/content")
async def update_content(data: ContentInput, admin=Depends(get_current_admin)):
    payload = {k: v for k, v in data.model_dump().items() if v is not None}
    await db.site_content.update_one({"id": "site"}, {"$set": payload}, upsert=True)
    doc = await db.site_content.find_one({"id": "site"}, {"_id": 0})
    return doc


@api_router.post("/auth/login")
async def admin_login(creds: AdminLogin):
    admin = await db.admins.find_one({"email": creds.email.lower()})
    if not admin or not verify_password(creds.password, admin["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(admin["email"])
    return {"token": token, "email": admin["email"]}


@api_router.get("/auth/me")
async def admin_me(admin=Depends(get_current_admin)):
    return admin


@api_router.post("/admin/products", response_model=Product)
async def create_product(data: ProductInput, admin=Depends(get_current_admin)):
    payload = data.model_dump()
    slug = payload.get("slug") or slugify(payload["title"])
    if await db.products.find_one({"slug": slug}):
        slug = f"{slug}-{str(uuid.uuid4())[:6]}"
    payload["slug"] = slug
    if not payload.get("original_price"):
        payload["original_price"] = payload["price"]
    if not payload.get("image"):
        payload["image"] = IMG["nb1"]
    product = Product(**payload).model_dump()
    product["rating"] = 5.0
    product["reviews"] = 20
    await db.products.insert_one(product)
    product.pop("_id", None)
    return product


@api_router.put("/admin/products/{slug}", response_model=Product)
async def update_product(slug: str, data: ProductInput, admin=Depends(get_current_admin)):
    existing = await db.products.find_one({"slug": slug})
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")
    payload = data.model_dump(exclude_none=True)
    payload.pop("slug", None)
    if not payload.get("original_price"):
        payload["original_price"] = payload.get("price", existing.get("original_price"))
    await db.products.update_one({"slug": slug}, {"$set": payload})
    updated = await db.products.find_one({"slug": slug}, {"_id": 0})
    return updated


@api_router.delete("/admin/products/{slug}")
async def delete_product(slug: str, admin=Depends(get_current_admin)):
    res = await db.products.delete_one({"slug": slug})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"success": True}


@api_router.post("/admin/upload")
async def upload_image(request: Request, file: UploadFile = File(...), admin=Depends(get_current_admin)):
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else "png"
    content_type = MIME_TYPES.get(ext, file.content_type or "application/octet-stream")
    path = f"{APP_NAME}/products/{uuid.uuid4()}.{ext}"
    data = await file.read()
    result = put_object(path, data, content_type)
    await db.files.insert_one({"id": str(uuid.uuid4()), "storage_path": result["path"], "original_filename": file.filename, "content_type": content_type, "created_at": datetime.now(timezone.utc).isoformat()})
    return {"url": f"/api/files/{result['path']}"}


@api_router.get("/files/{path:path}")
async def serve_file(path: str):
    record = await db.files.find_one({"storage_path": path})
    try:
        data, content_type = get_object(path)
    except Exception:
        raise HTTPException(status_code=404, detail="File not found")
    ct = record.get("content_type") if record else content_type
    return Response(content=data, media_type=ct)


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
