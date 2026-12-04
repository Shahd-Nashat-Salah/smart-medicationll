"""
Laboratory Report Extraction Parser
Extracts clinical biomarkers, values, units, reference ranges, and calculates confidence.
"""

import re
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class BiomarkerCandidate(BaseModel):
    candidateId: str
    rawText: str
    canonicalName: str
    testCode: Optional[str] = None
    numericValue: float
    unit: str
    referenceLow: Optional[float] = None
    referenceHigh: Optional[float] = None
    isOutOfRange: bool = False
    confidence: float = Field(ge=0.0, le=1.0)
    ambiguities: List[str] = []

class ExtractionResult(BaseModel):
    success: bool
    reportId: str
    detectedFacility: Optional[str] = None
    collectionDate: Optional[str] = None
    overallConfidence: float
    candidates: List[BiomarkerCandidate]
    disclaimer: str = (
        "AI-extracted candidate data only. Not verified for medical decision making until "
        "explicitly reviewed and confirmed by the patient."
    )

CANONICAL_CATALOG = [
    {
        "canonicalName": "Hemoglobin A1c",
        "testCode": "4548-4",
        "pattern": r"(?:hemoglobin\s+a1c|hba1c|glycohemoglobin|a1c)",
        "defaultUnit": "%",
        "refLow": 4.0,
        "refHigh": 5.6
    },
    {
        "canonicalName": "Fasting Glucose",
        "testCode": "1558-6",
        "pattern": r"(?:fasting\s+blood\s+glucose|fasting\s+glucose|glucose,\s+serum|glucose)",
        "defaultUnit": "mg/dL",
        "refLow": 70.0,
        "refHigh": 99.0
    },
    {
        "canonicalName": "HDL Cholesterol",
        "testCode": "2085-9",
        "pattern": r"(?:hdl\s+cholesterol|hdl-c|high\s+density\s+lipoprotein)",
        "defaultUnit": "mg/dL",
        "refLow": 40.0,
        "refHigh": None
    },
    {
        "canonicalName": "LDL Cholesterol",
        "testCode": "13457-7",
        "pattern": r"(?:ldl\s+cholesterol|ldl-c(?:\s*\(calc\))?|low\s+density\s+lipoprotein)",
        "defaultUnit": "mg/dL",
        "refLow": None,
        "refHigh": 100.0
    },
    {
        "canonicalName": "Total Cholesterol",
        "testCode": "2093-3",
        "pattern": r"(?:total\s+cholesterol|cholesterol,\s+total|cholesterol)",
        "defaultUnit": "mg/dL",
        "refLow": None,
        "refHigh": 200.0
    },
    {
        "canonicalName": "Triglycerides",
        "testCode": "2571-8",
        "pattern": r"(?:triglycerides|triglyceride|trig)",
        "defaultUnit": "mg/dL",
        "refLow": None,
        "refHigh": 150.0
    },
    {
        "canonicalName": "Serum Creatinine",
        "testCode": "2160-0",
        "pattern": r"(?:serum\s+creatinine|creatinine,\s+serum|creatinine)",
        "defaultUnit": "mg/dL",
        "refLow": 0.7,
        "refHigh": 1.3
    },
    {
        "canonicalName": "eGFR",
        "testCode": "33914-3",
        "pattern": r"(?:egfr|estimated\s+gfr|egfr\s+non-african\s+amer)",
        "defaultUnit": "mL/min/1.73m2",
        "refLow": 60.0,
        "refHigh": None
    },
    {
        "canonicalName": "TSH",
        "testCode": "3016-3",
        "pattern": r"(?:tsh|thyroid\s+stimulating\s+hormone)",
        "defaultUnit": "uIU/mL",
        "refLow": 0.4,
        "refHigh": 4.0
    },
    {
        "canonicalName": "Total Hemoglobin",
        "testCode": "718-7",
        "pattern": r"(?:hemoglobin|hgb|total\s+hemoglobin)",
        "defaultUnit": "g/dL",
        "refLow": 13.5,
        "refHigh": 17.5
    }
]

def extract_collection_date(text: str) -> Optional[str]:
    # Look for dates like 2026-10-14 or 10/14/2026
    iso_match = re.search(r"\b(20\d{2})[-/](0[1-9]|1[0-2])[-/](0[1-9]|[12]\d|3[01])\b", text)
    if iso_match:
        y, m, d = iso_match.groups()
        return f"{y}-{m}-{d}"
    us_match = re.search(r"\b(0[1-9]|1[0-2])/(0[1-9]|[12]\d|3[01])/(20\d{2})\b", text)
    if us_match:
        m, d, y = us_match.groups()
        return f"{y}-{m}-{d}"
    return None

def extract_facility(text: str) -> Optional[str]:
    lower = text.lower()
    if "quest diagnostics" in lower:
        return "Quest Diagnostics"
    if "labcorp" in lower or "laboratory corporation" in lower:
        return "LabCorp"
    if "mayo clinic" in lower:
        return "Mayo Clinic Laboratories"
    if "general hospital" in lower:
        return "General Hospital Pathology"
    return None

def parse_lab_text(raw_text: str, report_id: str = "doc_test") -> ExtractionResult:
    lines = raw_text.splitlines()
    candidates: List[BiomarkerCandidate] = []
    cand_counter = 1

    facility = extract_facility(raw_text)
    collection_date = extract_collection_date(raw_text)

    for line in lines:
        clean_line = line.strip()
        if not clean_line or len(clean_line) < 5:
            continue

        for item in CANONICAL_CATALOG:
            # Check pattern match
            match = re.search(item["pattern"], clean_line, re.IGNORECASE)
            if not match:
                continue

            # Look for numeric value after test name
            post_match = clean_line[match.end():]
            val_match = re.search(r"[:\s]+([<>]=?)?\s*(\d+(?:\.\d+)?)", post_match)
            if not val_match:
                continue

            num_str = val_match.group(2)
            try:
                num_val = float(num_str)
            except ValueError:
                continue

            # Extract unit if present
            unit = item["defaultUnit"]
            unit_match = re.search(r"\b(mg/dL|mmol/L|%|uIU/mL|mL/min(?:/1\.73m2)?|g/dL|ng/mL)\b", post_match, re.IGNORECASE)
            if unit_match:
                unit = unit_match.group(1)

            after_value = post_match[val_match.end():]

            # Reference range heuristics: dashed A-B or one-sided inequality (<X, <=X, >Y, >=Y)
            ref_low = item["refLow"]
            ref_high = item["refHigh"]
            range_match = re.search(r"(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)", after_value)
            ineq_match = None if range_match else re.search(r"(<=|<|>=|>)\s*(\d+(?:\.\d+)?)", after_value)
            if range_match:
                try:
                    ref_low = float(range_match.group(1))
                    ref_high = float(range_match.group(2))
                except ValueError:
                    pass
            elif ineq_match:
                try:
                    op, bound_str = ineq_match.groups()
                    bound = float(bound_str)
                    if op.startswith("<"):
                        ref_low = None
                        ref_high = bound
                    else:
                        ref_low = bound
                        ref_high = None
                except ValueError:
                    pass

            is_out = False
            if ref_low is not None and num_val < ref_low:
                is_out = True
            if ref_high is not None and num_val > ref_high:
                is_out = True

            # Calculate confidence
            confidence = 0.95
            ambiguities = []
            if not unit_match:
                confidence -= 0.1
                ambiguities.append("Unit inferred from standard catalog")
            if not range_match and not ineq_match and (ref_low is not None or ref_high is not None):
                confidence -= 0.05
                ambiguities.append("Reference range derived from default catalog")

            candidates.append(
                BiomarkerCandidate(
                    candidateId=f"cand_{cand_counter:02d}",
                    rawText=clean_line,
                    canonicalName=item["canonicalName"],
                    testCode=item["testCode"],
                    numericValue=num_val,
                    unit=unit,
                    referenceLow=ref_low,
                    referenceHigh=ref_high,
                    isOutOfRange=is_out,
                    confidence=round(confidence, 2),
                    ambiguities=ambiguities
                )
            )
            cand_counter += 1
            break  # Break inner catalog loop once matched on this line

    overall_conf = (
        round(sum(c.confidence for c in candidates) / len(candidates), 2)
        if candidates else 0.0
    )

    return ExtractionResult(
        success=len(candidates) > 0,
        reportId=report_id,
        detectedFacility=facility,
        collectionDate=collection_date,
        overallConfidence=overall_conf,
        candidates=candidates
    )
