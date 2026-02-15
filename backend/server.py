from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Dict, Optional, Any
import uuid
from datetime import datetime, timezone
import base64
from io import BytesIO
from PIL import Image
import PyPDF2
import json

from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'test_database')]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Model Adapter for future flexibility
class AIModelAdapter:
    def __init__(self, api_key: str, model_provider: str = "gemini", model_name: str = "gemini-3-flash-preview"):
        self.api_key = api_key
        self.model_provider = model_provider
        self.model_name = model_name
    
    async def extract_data_from_image(self, image_base64: str, document_type: str = "aadhaar") -> Dict[str, Any]:
        """Extract structured data from government form images"""
        
        # Create a new chat session for each request
        chat = LlmChat(
            api_key=self.api_key,
            session_id=str(uuid.uuid4()),
            system_message="You are an expert document data extraction AI specialized in Indian government forms. Extract data accurately and return it in JSON format."
        ).with_model(self.model_provider, self.model_name)
        
        # Define extraction prompt based on document type
        if document_type.lower() == "aadhaar":
            prompt = """Analyze this Aadhaar form image and extract the following information in JSON format:
            {
                "name": "Full name as written",
                "aadhaar_number": "Aadhaar number (12 digits)",
                "dob": "Date of Birth (DD/MM/YYYY)",
                "gender": "Gender (Male/Female/Other)",
                "address": "Complete address including house, street, landmark, city, state, pincode",
                "mobile": "Mobile number if visible",
                "email": "Email if visible",
                "father_name": "Father's/Husband's name if visible",
                "confidence_scores": {
                    "name": 0-100,
                    "aadhaar_number": 0-100,
                    "dob": 0-100,
                    "address": 0-100
                }
            }
            
            If any field is not visible or unclear, mark it as "Not visible" or "Unclear". 
            Provide confidence scores (0-100) for each extracted field based on image quality and clarity.
            Handle multilingual text (Hindi, English, regional languages).
            Return ONLY valid JSON, no additional text."""
        else:
            prompt = f"""Analyze this {document_type} form and extract all visible fields in JSON format.
            Include confidence scores for each field (0-100).
            Handle multilingual text appropriately.
            Return ONLY valid JSON, no additional text."""
        
        # Create image content
        image_content = ImageContent(image_base64=image_base64)
        
        # Send message with image
        user_message = UserMessage(
            text=prompt,
            file_contents=[image_content]
        )
        
        try:
            response = await chat.send_message(user_message)
            
            # Parse JSON response
            # Remove markdown code blocks if present
            response_text = response.strip()
            if response_text.startswith("```"):
                # Extract JSON from markdown code block
                lines = response_text.split("\n")
                json_lines = []
                in_json = False
                for line in lines:
                    if line.startswith("```"):
                        in_json = not in_json
                        continue
                    if in_json:
                        json_lines.append(line)
                response_text = "\n".join(json_lines)
            
            extracted_data = json.loads(response_text)
            return extracted_data
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse JSON response: {e}")
            logger.error(f"Raw response: {response}")
            return {
                "error": "Failed to parse extracted data",
                "raw_response": response[:500]  # First 500 chars for debugging
            }
        except Exception as e:
            logger.error(f"Extraction error: {e}")
            raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")

# Configure logging (before using logger)
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize AI Model
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
if not EMERGENT_LLM_KEY:
    logger.warning("EMERGENT_LLM_KEY not found in environment variables")

ai_model = AIModelAdapter(api_key=EMERGENT_LLM_KEY)

# Define Models
class DocumentUpload(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    document_type: str = "aadhaar"
    status: str = "pending"  # pending, processing, completed, failed
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    processed_at: Optional[datetime] = None
    extracted_data: Optional[Dict[str, Any]] = None
    file_size: Optional[int] = None

class ExtractionResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    document_id: str
    extracted_data: Dict[str, Any]
    status: str
    confidence_scores: Optional[Dict[str, float]] = None
    processing_time: Optional[float] = None

class DocumentUpdate(BaseModel):
    extracted_data: Dict[str, Any]
    reviewed: bool = True

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Setu-AI API - Document Intelligence Platform", "version": "1.0"}

@api_router.post("/documents/upload")
async def upload_document(file: UploadFile = File(...), document_type: str = "aadhaar"):
    """Upload a document for processing"""
    try:
        # Read file
        contents = await file.read()
        file_size = len(contents)
        
        # Convert to base64 for storage and processing
        image_base64 = None
        
        # Check file type and convert to base64
        if file.content_type and "image" in file.content_type:
            # Process image
            image = Image.open(BytesIO(contents))
            # Convert to RGB if necessary
            if image.mode != "RGB":
                image = image.convert("RGB")
            # Resize if too large (max 2048px)
            max_size = 2048
            if max(image.size) > max_size:
                ratio = max_size / max(image.size)
                new_size = tuple(int(dim * ratio) for dim in image.size)
                image = image.resize(new_size, Image.Resampling.LANCZOS)
            # Convert to base64
            buffer = BytesIO()
            image.save(buffer, format="JPEG", quality=85)
            image_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
        elif file.content_type == "application/pdf":
            # For PDF, extract first page as image
            pdf_reader = PyPDF2.PdfReader(BytesIO(contents))
            # For now, we'll process the metadata
            # In production, you'd convert PDF page to image
            # For demo, we'll return an error asking for image format
            raise HTTPException(status_code=400, detail="PDF processing requires image conversion. Please upload images (JPG, PNG) for now.")
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Please upload images (JPG, PNG)")
        
        # Create document record
        doc = DocumentUpload(
            filename=file.filename or "unknown",
            document_type=document_type,
            status="processing",
            file_size=file_size
        )
        
        # Save to database
        doc_dict = doc.model_dump()
        doc_dict['uploaded_at'] = doc_dict['uploaded_at'].isoformat()
        await db.documents.insert_one(doc_dict)
        
        # Process with AI
        try:
            extracted_data = await ai_model.extract_data_from_image(image_base64, document_type)
            
            # Update document with extracted data
            update_data = {
                "extracted_data": extracted_data,
                "status": "completed",
                "processed_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.documents.update_one(
                {"id": doc.id},
                {"$set": update_data}
            )
            
            return {
                "success": True,
                "document_id": doc.id,
                "filename": doc.filename,
                "status": "completed",
                "extracted_data": extracted_data
            }
        except Exception as e:
            logger.error(f"Processing error: {e}")
            # Update status to failed
            await db.documents.update_one(
                {"id": doc.id},
                {"$set": {"status": "failed"}}
            )
            raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@api_router.get("/documents", response_model=List[Dict[str, Any]])
async def get_documents():
    """Get all processed documents"""
    try:
        documents = await db.documents.find({}, {"_id": 0}).sort("uploaded_at", -1).to_list(1000)
        return documents
    except Exception as e:
        logger.error(f"Error fetching documents: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch documents")

@api_router.get("/documents/{document_id}")
async def get_document(document_id: str):
    """Get a specific document"""
    try:
        document = await db.documents.find_one({"id": document_id}, {"_id": 0})
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        return document
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching document: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch document")

@api_router.put("/documents/{document_id}")
async def update_document(document_id: str, update: DocumentUpdate):
    """Update extracted data after human review"""
    try:
        result = await db.documents.update_one(
            {"id": document_id},
            {"$set": {
                "extracted_data": update.extracted_data,
                "reviewed": update.reviewed,
                "reviewed_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Document not found")
        
        return {"success": True, "message": "Document updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating document: {e}")
        raise HTTPException(status_code=500, detail="Failed to update document")

@api_router.get("/stats")
async def get_stats():
    """Get processing statistics"""
    try:
        total = await db.documents.count_documents({})
        completed = await db.documents.count_documents({"status": "completed"})
        processing = await db.documents.count_documents({"status": "processing"})
        failed = await db.documents.count_documents({"status": "failed"})
        
        # Calculate average confidence if available
        pipeline = [
            {"$match": {"status": "completed", "extracted_data.confidence_scores": {"$exists": True}}},
            {"$project": {"confidence_scores": "$extracted_data.confidence_scores"}}
        ]
        docs_with_confidence = await db.documents.aggregate(pipeline).to_list(1000)
        
        avg_confidence = 0
        if docs_with_confidence:
            total_confidence = 0
            count = 0
            for doc in docs_with_confidence:
                if doc.get('confidence_scores'):
                    scores = doc['confidence_scores'].values()
                    total_confidence += sum(scores)
                    count += len(scores)
            avg_confidence = total_confidence / count if count > 0 else 0
        
        return {
            "total_documents": total,
            "completed": completed,
            "processing": processing,
            "failed": failed,
            "average_confidence": round(avg_confidence, 2)
        }
    except Exception as e:
        logger.error(f"Error fetching stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch statistics")

@api_router.delete("/documents/{document_id}")
async def delete_document(document_id: str):
    """Delete a document"""
    try:
        result = await db.documents.delete_one({"id": document_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Document not found")
        return {"success": True, "message": "Document deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting document: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete document")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()