"""
Tests for AI Service FastAPI Endpoints
"""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

SYNTHETIC_LAB_TEXT = """
LABCORP - PATIENT REPORT
Collected: 2026-09-18
Test Name         Result    Flag    Reference
Fasting Glucose   112       HIGH    70-99 mg/dL
Hemoglobin A1c    5.4               4.0-5.6 %
"""

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "HEALTHY"
    assert data["service"] == "smart-medication-ai"

def test_extract_lab_report_unauthorized_without_secret():
    payload = {
        "reportId": "rep_test_unauth",
        "rawText": SYNTHETIC_LAB_TEXT
    }
    response = client.post("/extract/lab-report", json=payload)
    assert response.status_code == 401

def test_extract_lab_report_success_with_internal_secret():
    payload = {
        "reportId": "rep_test_auth",
        "rawText": SYNTHETIC_LAB_TEXT
    }
    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    response = client.post("/extract/lab-report", json=payload, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["reportId"] == "rep_test_auth"
    assert len(data["candidates"]) >= 2

    biomarker_names = [c["canonicalName"] for c in data["candidates"]]
    assert "Fasting Glucose" in biomarker_names
    assert "Hemoglobin A1c" in biomarker_names

def test_extract_lab_report_upload_multipart():
    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    files = {
        "file": ("lab_report.txt", SYNTHETIC_LAB_TEXT.encode("utf-8"), "text/plain")
    }
    data = {
        "reportId": "rep_multipart_test"
    }
    response = client.post("/extract/lab-report/upload", files=files, data=data, headers=headers)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["success"] is True
    assert res_data["reportId"] == "rep_multipart_test"
    assert len(res_data["candidates"]) >= 2

def test_recognize_medication_endpoint():
    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    data = {
        "rawText": "Prescription: Metformin 500 mg oral tablet twice daily"
    }
    response = client.post("/recognize/medication", data=data, headers=headers)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["success"] is True
    assert res_data["detectedName"] == "Metformin"
    assert res_data["detectedStrength"] == "500 mg"

def test_recognize_medication_rejects_empty_input():
    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    response = client.post("/recognize/medication", data={}, headers=headers)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["success"] is False
    assert res_data["detectedName"] == "Unknown Medication"

def test_extract_lab_report_upload_handles_corrupt_pdf_gracefully():
    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    files = {
        "file": ("bad.pdf", b"%PDF-1.4\nnot-a-valid-stream", "application/pdf")
    }
    response = client.post(
        "/extract/lab-report/upload",
        files=files,
        data={"reportId": "rep_bad_pdf"},
        headers=headers,
    )
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["reportId"] == "rep_bad_pdf"
    assert len(res_data["candidates"]) == 0


def test_recognize_medication_text_json_and_binary_image_safety(monkeypatch):
    import io
    from PIL import Image
    import pytesseract

    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }

    # 1. JSON text endpoint consumed by Next.js /api/recognize/medication
    json_res = client.post(
        "/recognize/medication/text",
        json={"ocr_text": "Glucophage XR 500mg oral tablet", "barcode": ""},
        headers=headers,
    )
    assert json_res.status_code == 200
    json_body = json_res.json()
    assert json_body["success"] is True
    assert json_body["detectedName"] == "Glucophage XR"
    assert json_body["strength"] == "500mg"

    # 2. Multipart image OCR path using PIL + mocked pytesseract (never decodes raw PNG bytes)
    buf = io.BytesIO()
    Image.new("RGB", (120, 40), color="white").save(buf, format="PNG")
    png_bytes = buf.getvalue()

    monkeypatch.setattr(
        pytesseract,
        "image_to_string",
        lambda img, lang=None: "Lipitor 20mg Film Coated Tablets",
    )

    img_res = client.post(
        "/recognize/medication",
        files={"file": ("box.png", png_bytes, "image/png")},
        headers=headers,
    )
    assert img_res.status_code == 200
    img_body = img_res.json()
    assert img_body["success"] is True
    assert img_body["name"] == "Lipitor"
    assert img_body["strength"] == "20mg"


def test_scanned_pdf_and_image_lab_ocr_with_mocked_tesseract(monkeypatch):
    import io
    from PIL import Image
    import pytesseract

    headers = {
        "X-Internal-Secret": "development-internal-shared-secret-32-chars-min"
    }
    buf = io.BytesIO()
    Image.new("RGB", (160, 80), color="white").save(buf, format="PNG")
    png_bytes = buf.getvalue()

    monkeypatch.setattr(pytesseract, "image_to_string", lambda img, lang=None: SYNTHETIC_LAB_TEXT)

    res = client.post(
        "/extract/lab-report/upload",
        files={"file": ("scan.png", png_bytes, "image/png")},
        data={"reportId": "rep_img_ocr"},
        headers=headers,
    )
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["reportId"] == "rep_img_ocr"
    assert body["detectedFacility"] == "LabCorp"
    assert any(c["canonicalName"] == "Fasting Glucose" for c in body["candidates"])


