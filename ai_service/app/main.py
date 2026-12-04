"""
Smart Medication Adherence Platform — AI & Document Extraction Microservice
FastAPI Application Entrypoint
"""

import hmac
import io
import os
import re
import shutil
from typing import Optional

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.parsers.lab_parser import ExtractionResult, parse_lab_text

app = FastAPI(
    title="Smart Medication AI Service",
    description="Stateless OCR and clinical document extraction engine",
    version="1.1.0",
)

# Restrict CORS origins via environment configuration rather than wildcard
_raw_origins = os.getenv("ALLOWED_ORIGINS", "http://127.0.0.1:3000,http://localhost:3000")
ALLOWED_ORIGINS = [origin.strip() for origin in _raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Internal-Secret", "Authorization"],
)

_DEV_FALLBACK_SECRET = "development-internal-shared-secret-32-chars-min"


def _configured_internal_secret() -> str:
    env_secret = os.getenv("INTERNAL_SERVICE_SECRET", "").strip()
    is_prod = (
        os.getenv("ENVIRONMENT", "").lower() == "production"
        or os.getenv("NODE_ENV", "").lower() == "production"
    )
    if is_prod:
        return env_secret
    return env_secret or _DEV_FALLBACK_SECRET


def verify_internal_secret(x_internal_secret: Optional[str] = Header(None)):
    expected = _configured_internal_secret()
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="INTERNAL_SERVICE_SECRET is not configured in production",
        )
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Internal-Secret header",
        )


def _ocr_pil_image(img) -> str:
    """Runs Tesseract OCR cleanly via pytesseract, falling back to English if Arabic traineddata is absent."""
    import pytesseract

    try:
        return (pytesseract.image_to_string(img, lang="eng+ara") or "").strip()
    except Exception:
        try:
            return (pytesseract.image_to_string(img) or "").strip()
        except Exception:
            return ""


def _extract_pdf_text(content: bytes, max_ocr_pages: int = 5) -> str:
    """Extracts embedded PDF text first, then rasterizes scanned pages via pypdfium2 for OCR."""
    doc_text = ""
    try:
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(content))
        pages_text = [page.extract_text() or "" for page in reader.pages]
        doc_text = "\n".join(pages_text).strip()
    except Exception:
        doc_text = ""

    if len(doc_text) >= 25:
        return doc_text

    # Scanned/image PDF fallback via pypdfium2 + pytesseract
    try:
        import pypdfium2 as pdfium

        pdf_doc = pdfium.PdfDocument(io.BytesIO(content))
        ocr_pages = []
        page_count = min(len(pdf_doc), max_ocr_pages)
        for idx in range(page_count):
            page = pdf_doc[idx]
            bitmap = page.render(scale=2.0)
            pil_image = bitmap.to_pil()
            text = _ocr_pil_image(pil_image)
            if text:
                ocr_pages.append(text)
            page.close()
        pdf_doc.close()
        rasterized_text = "\n".join(ocr_pages).strip()
        return rasterized_text or doc_text
    except Exception:
        return doc_text


@app.get("/health", tags=["Health"])
def health_check():
    tesseract_ready = bool(shutil.which("tesseract"))
    engines = ["pdf_text_layer", "pypdfium2_rasterizer", "catalog_parser"]
    if tesseract_ready:
        engines.append("pytesseract_ocr")
    return {
        "status": "HEALTHY",
        "service": "smart-medication-ai",
        "version": "1.1.0",
        "tesseractAvailable": tesseract_ready,
        "ocrEngines": engines,
    }


class LabExtractionRequest(BaseModel):
    reportId: str
    rawText: Optional[str] = None
    fileUrl: Optional[str] = None


@app.post("/extract/lab-report", response_model=ExtractionResult, tags=["Extraction"])
async def extract_lab_report(
    payload: LabExtractionRequest,
    x_internal_secret: Optional[str] = Header(None),
):
    verify_internal_secret(x_internal_secret)

    if not payload.rawText:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="payload.rawText must be provided",
        )

    return parse_lab_text(payload.rawText, report_id=payload.reportId)


@app.post("/extract/lab-report/upload", response_model=ExtractionResult, tags=["Extraction"])
async def extract_lab_report_upload(
    file: UploadFile = File(...),
    reportId: Optional[str] = Form(None),
    rawText: Optional[str] = Form(None),
    x_internal_secret: Optional[str] = Header(None),
):
    verify_internal_secret(x_internal_secret)

    content = await file.read()
    filename_lower = (file.filename or "").lower()
    content_type = (file.content_type or "").lower()
    doc_text = (rawText or "").strip()

    is_pdf = (
        content_type == "application/pdf"
        or filename_lower.endswith(".pdf")
        or content[:4] == b"%PDF"
    )
    is_image = content_type.startswith("image/") or filename_lower.endswith(
        (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff")
    )

    if not doc_text and is_pdf:
        doc_text = _extract_pdf_text(content)
    elif not doc_text and is_image:
        try:
            from PIL import Image

            with Image.open(io.BytesIO(content)) as img:
                doc_text = _ocr_pil_image(img)
        except Exception:
            doc_text = ""
    elif not doc_text:
        doc_text = content.decode("utf-8", errors="ignore").strip()

    rep_id = reportId or file.filename or "rep_upload"
    return parse_lab_text(doc_text, report_id=rep_id)


class MedicationTextRequest(BaseModel):
    ocr_text: Optional[str] = None
    rawText: Optional[str] = None
    barcode: Optional[str] = None


class MedicationRecognitionResult(BaseModel):
    success: bool
    matched: bool = False
    detectedName: Optional[str] = None
    detectedStrength: Optional[str] = None
    detectedForm: Optional[str] = None
    name: Optional[str] = None
    strength: Optional[str] = None
    form: Optional[str] = None
    extracted_text: Optional[str] = None
    confidence: float
    disclaimer: str


_MED_NAME_PATTERN = re.compile(
    r"\b(Glucophage(?:\s+XR)?|Cidophage|Metformin|Zestril|Sinopril|Lisinopril|Lipitor|"
    r"Atorvastatin|Ator|Norvasc|Amlodipine|Concor|Bisoprolol|Plavix|Clopidogrel|"
    r"Losec(?:\s+MUPS)?|Omeprazole|Eltroxin|Levothyroxine|Amaryl|Glimepiride|"
    r"Marevan|Warfarin|Aspocid|Aspirin|Brufen|Ibuprofen|Panadol(?:\s+Advance)?|"
    r"Paracetamol|Cozaar|Losartan|Amoxicillin)\b",
    re.IGNORECASE,
)


def _parse_medication_text(text_to_parse: str) -> MedicationRecognitionResult:
    clean_text = text_to_parse.strip()
    detected_name = None
    detected_strength = None
    detected_form = "TABLET"

    med_match = _MED_NAME_PATTERN.search(clean_text)
    if med_match:
        detected_name = " ".join(
            part.upper() if part.upper() in {"XR", "ER", "SR", "CR", "MUPS"} else part.capitalize()
            for part in med_match.group(1).split()
        )

    str_match = re.search(r"\b(\d+(?:\.\d+)?)\s*(mg|mcg|ml|g|iu)\b", clean_text, re.IGNORECASE)
    if str_match:
        detected_strength = f"{str_match.group(1)} {str_match.group(2).lower()}"

    form_match = re.search(
        r"\b(tablet|tablets|capsule|capsules|liquid|injection|inhaler|drops|patch)\b",
        clean_text,
        re.IGNORECASE,
    )
    if form_match:
        raw_form = form_match.group(1).upper()
        detected_form = raw_form if raw_form == "DROPS" else raw_form.rstrip("S")

    has_match = bool(detected_name or detected_strength)
    return MedicationRecognitionResult(
        success=has_match,
        matched=has_match,
        detectedName=detected_name or "Unknown Medication",
        detectedStrength=detected_strength or "Unspecified",
        detectedForm=detected_form,
        name=detected_name,
        strength=detected_strength.replace(" ", "") if detected_strength else None,
        form=detected_form,
        extracted_text=clean_text,
        confidence=0.88 if detected_name else (0.50 if detected_strength else 0.25),
        disclaimer="Candidate recognition only. User must confirm prescription details.",
    )


@app.post("/recognize/medication", response_model=MedicationRecognitionResult, tags=["Medication"])
async def recognize_medication(
    file: Optional[UploadFile] = File(None),
    image: Optional[UploadFile] = File(None),
    rawText: Optional[str] = Form(None),
    x_internal_secret: Optional[str] = Header(None),
):
    verify_internal_secret(x_internal_secret)

    parts = [rawText.strip()] if rawText and rawText.strip() else []
    upload = file or image
    if upload:
        content = await upload.read()
        content_type = (upload.content_type or "").lower()
        filename_lower = (upload.filename or "").lower()
        if content_type.startswith("text/") or filename_lower.endswith(".txt"):
            decoded = content.decode("utf-8", errors="ignore").strip()
            if decoded:
                parts.append(decoded)
        else:
            try:
                from PIL import Image

                with Image.open(io.BytesIO(content)) as img:
                    ocr_text = _ocr_pil_image(img)
                    if ocr_text:
                        parts.append(ocr_text)
            except Exception:
                # Non-image/corrupt payload must never feed raw binary bytes to regex
                pass

    return _parse_medication_text(" ".join(parts))


@app.post(
    "/recognize/medication/text",
    response_model=MedicationRecognitionResult,
    tags=["Medication"],
)
async def recognize_medication_text(
    payload: MedicationTextRequest,
    x_internal_secret: Optional[str] = Header(None),
):
    verify_internal_secret(x_internal_secret)
    combined = " ".join(
        val.strip()
        for val in [payload.barcode or "", payload.ocr_text or "", payload.rawText or ""]
        if val and val.strip()
    )
    return _parse_medication_text(combined)
