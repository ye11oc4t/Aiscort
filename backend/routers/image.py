import os
import base64
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from utils.face import process_image
from utils.ocr import ocr_image_bytes
from utils.pii import mask_text

router = APIRouter(prefix="/image", tags=["image"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20MB


@router.post("/filter")
async def filter_image(
    file: UploadFile = File(...),
    blur_mode: str = Form("none"),    # "none" | "face" | "background"
    pii_mode: str = Form("blackbox"), # "blackbox" | "none"
    remove_metadata: bool = Form(True),
):
    """
    이미지 업로드 → 메타데이터 제거 → 얼굴 블러 → PII 블랙박스 → 결과 반환
    """
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"지원 형식: {', '.join(ALLOWED_EXTENSIONS)}")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="파일 크기는 20MB 이하여야 합니다.")

    # OCR로 텍스트도 추출해서 findings 반환
    try:
        ocr_text = ocr_image_bytes(file_bytes)
        text_result = mask_text(ocr_text)
    except Exception:
        text_result = {"findings": [], "count": 0, "masked": ""}

    try:
        result = process_image(
            image_bytes=file_bytes,
            blur_mode=blur_mode,
            pii_mode=pii_mode,
            remove_metadata=remove_metadata,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"이미지 처리 실패: {str(e)}")

    # base64로 인코딩해서 반환
    encoded = base64.b64encode(result["image"]).decode("utf-8")

    return {
        "image_base64": encoded,
        "face_count": result["face_count"],
        "pii_findings": text_result["findings"],
        "pii_count": text_result["count"],
        "metadata_removed": result["metadata_removed"],
        "ocr_text": text_result.get("masked", ""),
    }