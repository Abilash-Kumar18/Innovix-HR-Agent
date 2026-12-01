import os
import random
import certifi 
import shutil
import datetime
from fastapi import FastAPI, HTTPException, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from bson import ObjectId
import json

import uvicorn
from app.agents.employee_agent import stream_agent_response

# --- LangChain & Pinecone Imports ---
from pinecone import Pinecone
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_pinecone import PineconeVectorStore
import base64
from fastapi.responses import Response, StreamingResponse

# --- Agent Imports ---
from app.agents.employee_agent import get_agent_response
from app.tools.hr_tools import get_calendar_service, send_standard_email

# Ensure policy data folder exists
os.makedirs("data/policies", exist_ok=True)




# ==========================================
# 1. DATABASE CONNECTION (Robust SSL Setup)
# ==========================================
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")

print(f"🔌 Connecting to MongoDB...")

try:
    client = AsyncIOMotorClient(
        MONGO_URI, 
        tlsCAFile=certifi.where(),
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=10000,
        socketTimeoutMS=10000
    )
    db = client["innvoix_hr"]
    print("✅ Database Connection Successful")
except Exception as e:
    print(f"❌ Critical DB Error: {e}")

# ==========================================
# 2. APP SETUP & CORS
# ==========================================
app = FastAPI(title="Innvoix HR Agent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================================
# 3. PYDANTIC MODELS (Merged)
# ==========================================
class StreamChatRequest(BaseModel):
    message: str
    employee_id: str
    document_context: str = "" # Field to hold extracted text!
class LoginRequest(BaseModel):
    email: str
    password: str
    role: str

class ChatRequest(BaseModel):
    message: str
    employee_id: str = "emp_001"

class ApprovalAction(BaseModel):
    status: str  # Frontend will send "APPROVED" or "REJECTED"

class TicketCreate(BaseModel):
    employee_id: str
    employee_name: str
    type: str
    startDate: str
    days: str
    reason: str
    role: str = "employee"

class TicketUpdate(BaseModel):
    status: str

class EmployeeCreate(BaseModel):
    name: str
    email: str
    password: str = "1234"
    department: str = "General"
    role: str = "employee"
    casual_leaves_left: int = 12
    sick_leaves_left: int = 10
    onboarding_status: str = "Completed"

class EmployeeUpdate(BaseModel):
    name: str = None
    email: str = None
    department: str = None
    role: str = None
    casual_leaves_left: int = None
    sick_leaves_left: int = None
    onboarding_status: str = None

class ProfileUpdate(BaseModel):
    name: str = None
    email: str = None
    department: str = None
    phone_number: str = None
    home_address: str = None
    emergency_contact: str = None
    location: str = None
    bio: str = None

class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str

class PasswordOtpVerify(BaseModel):
    otp: str
    new_password: str

class PreferencesUpdate(BaseModel):
    email_notifications: bool = True
    leave_alerts: bool = True
    policy_alerts: bool = True
    timezone: str = "Asia/Kolkata"
    language: str = "English"
    compact_sidebar: bool = False

# --- HELPER FUNCTION ---
def format_mongo_doc(doc):
    """Converts MongoDB ObjectId to a string for JSON serialization."""
    if doc and "_id" in doc:
        doc["_id"] = str(doc["_id"])
    return doc

# ==========================================
# Root Endpoint
# ==========================================
@app.get("/")
def read_root():
    return {"status": "Active", "message": "Innvoix Backend is Connected and Running! 🚀"}

# ==========================================
# 4. AUTH & USER ENDPOINTS
# ==========================================
@app.post("/api/auth/login")
async def login(request: LoginRequest):
    try:
        user_record = await db["users"].find_one({
            "email": request.email, 
            "password": request.password
        })
    except Exception as e:
        print(f"❌ DB Login Error: {e}")
        raise HTTPException(status_code=500, detail="Database Connection Failed")
    
    if not user_record:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if user_record.get("role") != request.role:
         raise HTTPException(status_code=403, detail=f"Access Denied: You are registered as '{user_record.get('role')}', not '{request.role}'")

    return {
        "message": "Login successful",
        "user_id": str(user_record["_id"]),
        "name": user_record.get("name"),
        "role": user_record.get("role")
    }

@app.get("/api/users/{user_id}")
async def get_user_profile(user_id: str):
    try:
        user = await db["users"].find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        avatar_doc = await db["profile_images"].find_one({"user_id": str(user["_id"])}, {"_id": 1})
        
        user_data = {
            "id": str(user["_id"]),
            "employee_id": user.get("employee_id", ""),
            "name": user.get("name"),
            "role": user.get("role"),
            "department": user.get("department", "General"),
            "email": user.get("email"),
            "phone_number": user.get("phone_number", ""),
            "home_address": user.get("home_address", ""),
            "emergency_contact": user.get("emergency_contact", ""),
            "location": user.get("location", "Remote"),
            "bio": user.get("bio", ""),
            "has_avatar": avatar_doc is not None,
            "onboarding_status": user.get("onboarding_status", "Completed"),
            "casual_leaves_left": user.get("casual_leaves_left", 0),
            "sick_leaves_left": user.get("sick_leaves_left", 0),
            "preferences": user.get("preferences", {
                "email_notifications": True,
                "leave_alerts": True,
                "policy_alerts": True,
                "timezone": "Asia/Kolkata",
                "language": "English",
                "compact_sidebar": False,
            }),
        }
        return {"status": "success", "data": user_data}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid User ID format")

@app.post("/api/users/{user_id}")
@app.put("/api/users/{user_id}")
async def update_user_profile(user_id: str, profile: ProfileUpdate):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid User ID format")

    user = await db["users"].find_one({"_id": oid})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    update_data = {k: v.strip() if isinstance(v, str) else v for k, v in profile.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No profile fields provided")

    await db["users"].update_one({"_id": oid}, {"$set": update_data})
    if user.get("employee_id"):
        await db["employees"].update_one({"employee_id": user["employee_id"]}, {"$set": update_data})

    return await get_user_profile(user_id)

@app.post("/api/users/{user_id}/avatar")
async def upload_user_avatar(user_id: str, file: UploadFile = File(...)):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid User ID format")

    user = await db["users"].find_one({"_id": oid})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, WEBP, or GIF images are allowed.")

    file_bytes = await file.read()
    if len(file_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image size must be 5 MB or less.")

    encoded = base64.b64encode(file_bytes).decode("utf-8")
    await db["profile_images"].update_one(
        {"user_id": user_id},
        {
            "$set": {
                "user_id": user_id,
                "filename": file.filename,
                "content_type": file.content_type,
                "file_data": encoded,
                "updated_at": datetime.datetime.utcnow(),
            }
        },
        upsert=True,
    )
    return {"status": "success", "message": "Profile image saved to MongoDB."}

@app.get("/api/users/{user_id}/avatar")
async def get_user_avatar(user_id: str):
    doc = await db["profile_images"].find_one({"user_id": user_id})
    if not doc or "file_data" not in doc:
        raise HTTPException(status_code=404, detail="Profile image not found.")
    img_bytes = base64.b64decode(doc["file_data"])
    return Response(content=img_bytes, media_type=doc.get("content_type", "image/png"))

@app.delete("/api/users/{user_id}/avatar")
@app.post("/api/users/{user_id}/avatar/delete")
async def delete_user_avatar(user_id: str):
    await db["profile_images"].delete_one({"user_id": user_id})
    return {"status": "success", "message": "Profile image removed."}

@app.delete("/api/users/{user_id}/details")
@app.post("/api/users/{user_id}/details/clear")
async def clear_user_profile_details(user_id: str):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid User ID format")

    user = await db["users"].find_one({"_id": oid})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    cleared = {
        "phone_number": "",
        "home_address": "",
        "emergency_contact": "",
        "bio": "",
    }
    await db["users"].update_one({"_id": oid}, {"$set": cleared})
    if user.get("employee_id"):
        await db["employees"].update_one({"employee_id": user["employee_id"]}, {"$set": cleared})

    return await get_user_profile(user_id)

@app.post("/api/users/{user_id}/password")
@app.put("/api/users/{user_id}/password")
async def change_user_password(user_id: str, payload: PasswordUpdate):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid User ID format")

    user = await db["users"].find_one({"_id": oid})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.get("password") != payload.current_password:
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    if len(payload.new_password) < 4:
        raise HTTPException(status_code=400, detail="New password must be at least 4 characters.")

    await db["users"].update_one({"_id": oid}, {"$set": {"password": payload.new_password}})
    return {"status": "success", "message": "Password updated successfully."}

@app.post("/api/users/{user_id}/password/send-otp")
async def send_password_reset_otp(user_id: str):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid User ID format")

    user = await db["users"].find_one({"_id": oid})
    if not user or not user.get("email"):
        raise HTTPException(status_code=404, detail="User or user email not found")

    otp_code = f"{random.randint(100000, 999999)}"
    expires_at = datetime.datetime.utcnow() + datetime.timedelta(minutes=10)

    await db["password_otps"].delete_many({"user_id": user_id})
    await db["password_otps"].insert_one({
        "user_id": user_id,
        "email": user["email"],
        "otp": otp_code,
        "expires_at": expires_at,
        "used": False,
    })

    otp_body = (
        f"Hello {user.get('name', 'User')},\n\n"
        f"We received a request to reset your Innvoix HR Portal password.\n\n"
        f"Your 6-digit verification OTP is: {otp_code}\n\n"
        f"This OTP is valid for 10 minutes. If you did not request this, please ignore this email.\n\n"
        f"Regards,\nInnvoix HR Security"
    )
    send_standard_email(user["email"], "Your Innvoix HR Password Reset OTP", otp_body)
    return {"status": "success", "message": f"6-digit OTP sent to {user['email']}."}

@app.post("/api/users/{user_id}/password/verify-otp")
async def verify_password_reset_otp(user_id: str, payload: PasswordOtpVerify):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid User ID format")

    user = await db["users"].find_one({"_id": oid})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    otp_doc = await db["password_otps"].find_one({"user_id": user_id, "used": False})
    if not otp_doc:
        raise HTTPException(status_code=400, detail="No active OTP found. Please request a new OTP.")

    if otp_doc["expires_at"] < datetime.datetime.utcnow():
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new OTP.")

    if otp_doc["otp"] != payload.otp.strip():
        raise HTTPException(status_code=400, detail="Invalid OTP code.")

    if len(payload.new_password.strip()) < 4:
        raise HTTPException(status_code=400, detail="New password must be at least 4 characters.")

    await db["users"].update_one({"_id": oid}, {"$set": {"password": payload.new_password.strip()}})
    await db["password_otps"].update_one({"_id": otp_doc["_id"]}, {"$set": {"used": True}})
    return {"status": "success", "message": "Password reset successfully via OTP."}

@app.post("/api/users/{user_id}/preferences")
@app.put("/api/users/{user_id}/preferences")
async def update_user_preferences(user_id: str, prefs: PreferencesUpdate):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid User ID format")

    user = await db["users"].find_one({"_id": oid})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    prefs_dict = prefs.model_dump()
    await db["users"].update_one({"_id": oid}, {"$set": {"preferences": prefs_dict}})
    return {"status": "success", "message": "Settings saved.", "data": prefs_dict}

@app.get("/api/employees")
async def get_all_employees():
    """Updated by Dharani: Returns only standard employees."""
    try:
        docs = await db["users"].find({"role": "employee"}).to_list(100)
        return {"status": "success", "data": [format_mongo_doc(doc) for doc in docs]}
    except Exception:
        return {"status": "error", "data": []}

@app.post("/api/employees")
async def create_employee(emp: EmployeeCreate):
    existing = await db["users"].find_one({"email": emp.email})
    if existing:
        raise HTTPException(status_code=400, detail="An employee with this email already exists.")

    count = await db["users"].count_documents({})
    new_emp_id = f"emp_{count + 100}"

    user_doc = {
        "employee_id": new_emp_id,
        "name": emp.name,
        "email": emp.email,
        "password": emp.password,
        "role": emp.role,
        "department": emp.department,
        "casual_leaves_left": emp.casual_leaves_left,
        "sick_leaves_left": emp.sick_leaves_left,
        "onboarding_status": emp.onboarding_status,
    }
    result = await db["users"].insert_one(user_doc)
    user_doc["_id"] = str(result.inserted_id)

    await db["employees"].insert_one({
        "employee_id": new_emp_id,
        "name": emp.name,
        "email": emp.email,
        "role": emp.role,
        "department": emp.department,
        "casual_leaves_left": emp.casual_leaves_left,
        "sick_leaves_left": emp.sick_leaves_left,
        "status": "Active",
    })

    welcome_body = (
        f"Welcome to Innvoix Systems, {emp.name}!\n\n"
        f"We are thrilled to have you join our {emp.department} team.\n\n"
        f"Here are your portal login credentials:\n"
        f"Employee ID: {new_emp_id}\n"
        f"Email: {emp.email}\n"
        f"Temporary Password: {emp.password}\n\n"
        f"Please log in to the Innvoix HR Portal and update your password from Settings.\n\n"
        f"Warm regards,\n"
        f"Innvoix HR Team"
    )
    send_standard_email(emp.email, f"Welcome to Innvoix Systems, {emp.name}!", welcome_body)

    return {"status": "success", "message": "Employee created and welcome email sent.", "data": user_doc}

@app.put("/api/employees/{user_id}")
async def update_employee(user_id: str, emp: EmployeeUpdate):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid Employee ID")

    update_data = {k: v for k, v in emp.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields provided to update")

    existing = await db["users"].find_one({"_id": oid})
    if not existing:
        raise HTTPException(status_code=404, detail="Employee not found")

    await db["users"].update_one({"_id": oid}, {"$set": update_data})
    if existing.get("employee_id"):
        await db["employees"].update_one({"employee_id": existing["employee_id"]}, {"$set": update_data})

    updated = await db["users"].find_one({"_id": oid})
    return {"status": "success", "message": "Employee updated", "data": format_mongo_doc(updated)}

@app.delete("/api/employees/{user_id}")
async def delete_employee(user_id: str):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid Employee ID")

    existing = await db["users"].find_one({"_id": oid})
    if not existing:
        raise HTTPException(status_code=404, detail="Employee not found")

    await db["users"].delete_one({"_id": oid})
    if existing.get("employee_id"):
        await db["employees"].delete_one({"employee_id": existing["employee_id"]})

    if existing.get("email"):
        farewell_body = (
            f"Dear {existing.get('name', 'Team Member')},\n\n"
            f"Thank you for everything you have contributed during your time with Innvoix Systems. "
            f"Your dedication, collaboration, and hard work in the {existing.get('department', 'team')} department "
            f"have made a lasting impact on all of us.\n\n"
            f"As you step into your next chapter, we want you to know how much we appreciate the time we shared "
            f"and wish you continued growth, happiness, and success in all your future endeavors.\n\n"
            f"With heartfelt gratitude and warm wishes,\n"
            f"Innvoix HR & Leadership Team"
        )
        send_standard_email(
            existing["email"],
            "Thank You & Warmest Wishes from Innvoix Systems",
            farewell_body,
        )

    return {"status": "success", "message": "Employee deleted and farewell email sent."}

# ==========================================
# 5. AGENTIC CHAT ENDPOINT
# ==========================================
@app.post("/chat")
async def chat_endpoint(request: ChatRequest):
    try:
        print(f"📩 Chat Received from {request.employee_id}: {request.message}")
        response = await get_agent_response(request.message, employee_id=request.employee_id)
        print(f"📤 Agent Reply: {response}")
        return {"response": response}
    except Exception as e:
        print(f"❌ Agent Error: {e}")
        # Dharani's fix: Returns a string to the frontend instead of crashing
        return {"response": f"Sorry, my AI brain encountered an error: {str(e)}"}

# ==========================================
# 6. TICKETS ENDPOINTS (Dharani's Updates)
# ==========================================
@app.post("/api/tickets")
async def create_new_ticket(ticket: TicketCreate):
    new_ticket = ticket.model_dump()
    new_ticket["status"] = "Pending"
    new_ticket["date"] = datetime.datetime.now().strftime("%m/%d/%Y")
    await db["tickets"].insert_one(new_ticket)
    return {"status": "success", "message": "Ticket created"}

@app.get("/api/tickets")
async def get_all_tickets():
    docs = await db["tickets"].find().sort("date", -1).to_list(100)
    return {"status": "success", "data": [format_mongo_doc(doc) for doc in docs]}

@app.put("/api/tickets/{ticket_id}")
async def update_ticket_status(ticket_id: str, status_update: TicketUpdate):
    try:
        await db["tickets"].update_one(
            {"_id": ObjectId(ticket_id)}, 
            {"$set": {"status": status_update.status}}
        )
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=400, detail="Failed to update ticket")

# ==========================================
# 7. HR DASHBOARD GET ENDPOINTS (Devaroopa's Data)
# ==========================================
@app.get("/api/leaves")
async def get_leave_requests():
    cursor = db.leave_requests.find()
    docs = await cursor.to_list(length=100)
    return {"status": "success", "data": [format_mongo_doc(doc) for doc in docs]}

@app.get("/api/approvals")
async def get_pending_approvals():
    cursor = db.pending_approvals.find()
    docs = await cursor.to_list(length=100)
    return {"status": "success", "data": [format_mongo_doc(doc) for doc in docs]}

@app.get("/api/policies/drafts")
async def get_policy_drafts():
    cursor = db.policy_drafts.find()
    docs = await cursor.to_list(length=100)
    return {"status": "success", "data": [format_mongo_doc(doc) for doc in docs]}

# ==========================================
# 8. HR DASHBOARD PUT ENDPOINTS (Approvals)
# ==========================================
@app.put("/api/approvals/{trx_id}")
async def handle_approval(trx_id: str, action: ApprovalAction):
    print(f"🛡️ HR Action: Marking {trx_id} as {action.status}")
    if action.status == "APPROVED":
        result = await db.pending_approvals.delete_one({"trx_id": trx_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Transaction not found.")
        return {"status": "success", "message": f"Transaction {trx_id} approved and removed from queue."}
    else:
        await db.pending_approvals.update_one({"trx_id": trx_id}, {"$set": {"status": "REJECTED"}})
        return {"status": "success", "message": f"Transaction {trx_id} rejected."}

@app.put("/api/leaves/{req_id}")
async def handle_leave_approval(req_id: str, action: ApprovalAction):
    print(f"🛡️ HR Action: Marking Leave {req_id} as {action.status}")
    if action.status == "APPROVED":
        result = await db.leave_requests.delete_one({"req_id": req_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Leave request not found.")
        return {"status": "success", "message": f"Leave {req_id} approved and cleared from dashboard."}
    else:
        await db.leave_requests.update_one({"req_id": req_id}, {"$set": {"status": "REJECTED"}})
        return {"status": "success", "message": f"Leave {req_id} rejected."}

# ==========================================
# 9. POLICY DOCUMENT MANAGEMENT (Pinecone)
# ==========================================
@app.post("/api/policies/upload")
async def upload_new_policy(file: UploadFile = File(...)):
    print(f"📥 Received new policy document: {file.filename}")
    file_path = f"data/policies/{file.filename}"
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        print("📄 Loading and splitting document...")
        loader = PyPDFLoader(file_path)
        docs = loader.load()
        
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
        chunks = text_splitter.split_documents(docs)
        
        print(f"🧠 Embedding {len(chunks)} chunks into Pinecone Cloud...")
        # Force it to use your specific key variable and correct model name
        google_key = os.getenv("GEMINI_KEY_1") or os.getenv("GOOGLE_API_KEY")
        embeddings = GoogleGenerativeAIEmbeddings(
            model="gemini-embedding-001",
            google_api_key=google_key
        )
        index_name = os.getenv("PINECONE_INDEX_NAME")
        
        PineconeVectorStore.from_documents(
            documents=chunks,
            embedding=embeddings,
            index_name=index_name
        )
        
        # --- NEW CODE: Convert PDF to Base64 to store in MongoDB ---
        with open(file_path, "rb") as pdf_file:
            encoded_string = base64.b64encode(pdf_file.read()).decode('utf-8')
            
        await db.active_policies.insert_one({
            "filename": file.filename,
            "status": "Active Vectorized",
            "file_data": encoded_string  # <-- The physical file is now in the DB!
        })
        
        return {"status": "success", "message": f"Policy '{file.filename}' successfully uploaded to Pinecone!"}

    except Exception as e:
        print(f"❌ Error vectorizing document: {str(e)}")
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Failed to process PDF: {str(e)}")

@app.get("/api/policies/active")
async def get_active_policies():
    cursor = db.active_policies.find()
    docs = await cursor.to_list(length=100)
    return {"status": "success", "data": [format_mongo_doc(doc) for doc in docs]}

@app.delete("/api/policies/{policy_id}")
async def delete_policy(policy_id: str):
    print(f"🗑️ Deleting policy record: {policy_id}")
    
    policy_doc = await db.active_policies.find_one({"_id": ObjectId(policy_id)})
    if not policy_doc:
         raise HTTPException(status_code=404, detail="Policy not found in database.")
         
    filename = policy_doc["filename"]
    file_path = f"data/policies/{filename}"

    await db.active_policies.delete_one({"_id": ObjectId(policy_id)})
    
    if os.path.exists(file_path):
        os.remove(file_path)
        print(f"Removed physical file: {file_path}")

    try:
        pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
        index = pc.Index(os.getenv("PINECONE_INDEX_NAME"))
        index.delete(filter={"source": file_path})
        print(f"☁️ Purged all chunks for {filename} from Pinecone.")
    except Exception as e:
        print(f"⚠️ Warning: Could not purge from Pinecone: {str(e)}")

    return {"status": "success", "message": f"Policy '{filename}' successfully deleted from the AI Knowledge Base."}

# ==========================================
# 10. POLICY PDF DOWNLOAD ENDPOINT
# ==========================================
@app.get("/api/policies/download/{policy_id}")
async def download_policy(policy_id: str):
    """Fetches the Base64 PDF string from MongoDB and serves it as a downloadable file."""
    print(f"📥 Fetching PDF download for policy: {policy_id}")
    
    policy_doc = await db.active_policies.find_one({"_id": ObjectId(policy_id)})
    
    if not policy_doc or "file_data" not in policy_doc:
         raise HTTPException(status_code=404, detail="PDF data not found in database.")
         
    # Decode the Base64 string back into raw PDF bytes
    pdf_bytes = base64.b64decode(policy_doc["file_data"])
    
    # Serve it to the frontend as a real file!
    return Response(
        content=pdf_bytes, 
        media_type="application/pdf", 
        headers={"Content-Disposition": f"attachment; filename={policy_doc['filename']}"}
    )

@app.post("/api/chat/upload_document")
async def chat_document_upload(employee_id: str, document_type: str, file: UploadFile = File(...)):
    import base64
    file_bytes = await file.read()
    
    # Extract text if it's a PDF so the AI can read it!
    extracted_text = ""
    temp_path = f"data/policies/temp_{file.filename}"
    try:
        with open(temp_path, "wb") as f:
            f.write(file_bytes)
            
        if file.filename.lower().endswith('.pdf'):
            loader = PyPDFLoader(temp_path)
            docs = loader.load()
            extracted_text = "\n".join([doc.page_content for doc in docs])
        else:
            extracted_text = file_bytes.decode('utf-8', errors='ignore')
    except Exception as e:
        print(f"Could not extract text: {e}")
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
    
    # Save secure Base64 to MongoDB vault
    encoded_string = base64.b64encode(file_bytes).decode('utf-8')
    await db.employee_documents.insert_one({
        "employee_id": employee_id,
        "document_type": document_type, 
        "filename": file.filename,
        "file_data": encoded_string,
        "upload_date": datetime.datetime.utcnow(),
    })
    
    # Return the extracted text to React so it can inject it into the prompt!
    return {
        "status": "success", 
        "message": f"Document '{file.filename}' secured in vault.",
        "extracted_text": extracted_text 
    }
# --- 1. NEW REAL-TIME STREAMING ENDPOINT ---
@app.post("/api/chat/stream")
async def chat_stream_endpoint(request: StreamChatRequest):
    return StreamingResponse(
        stream_agent_response(request.message, request.employee_id, request.document_context), 
        media_type="text/event-stream"
    )

# ==========================================
# 11. GOOGLE CALENDAR EVENTS ENDPOINT
# ==========================================
@app.get("/api/calendar/events")
async def get_google_calendar_events(month: int = None, year: int = None):
    """Fetches live events from the configured Google Calendar for a given month and year."""
    now = datetime.datetime.now()
    target_month = month if month and 1 <= month <= 12 else now.month
    target_year = year if year else now.year

    time_min = datetime.datetime(target_year, target_month, 1, 0, 0, 0).isoformat() + "Z"
    if target_month == 12:
        time_max = datetime.datetime(target_year + 1, 1, 1, 0, 0, 0).isoformat() + "Z"
    else:
        time_max = datetime.datetime(target_year, target_month + 1, 1, 0, 0, 0).isoformat() + "Z"

    calendar_id = os.getenv("GOOGLE_CALENDAR_ID")
    if not calendar_id:
        raise HTTPException(status_code=500, detail="GOOGLE_CALENDAR_ID is not configured.")

    try:
        service = get_calendar_service()
        events_result = service.events().list(
            calendarId=calendar_id,
            timeMin=time_min,
            timeMax=time_max,
            singleEvents=True,
            orderBy="startTime"
        ).execute()

        raw_events = events_result.get("items", [])
        formatted_events = []
        for ev in raw_events:
            start_info = ev.get("start", {})
            end_info = ev.get("end", {})
            formatted_events.append({
                "id": ev.get("id"),
                "title": ev.get("summary", "Untitled Event"),
                "description": ev.get("description", ""),
                "location": ev.get("location", ""),
                "start": start_info.get("dateTime") or start_info.get("date"),
                "end": end_info.get("dateTime") or end_info.get("date"),
                "all_day": "date" in start_info and "dateTime" not in start_info,
                "html_link": ev.get("htmlLink", "")
            })

        return {
            "status": "success",
            "month": target_month,
            "year": target_year,
            "calendar_id": calendar_id,
            "data": formatted_events
        }
    except Exception as e:
        print(f"❌ Google Calendar Fetch Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch Google Calendar events: {str(e)}")

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)