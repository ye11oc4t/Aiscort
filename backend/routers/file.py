import os
from fastapi import APIRouter, UploadFile, File, HTTPException
from utils.ocr import extract_text_from_file, EXTENSION_MAP
from utils.pii import mask_text

router = APIRouter(prefix="/file", tags=["file"])

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".xlsx"}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20MB


@router.post("/filter")
async def filter_file(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"지원 형식: {', '.join(ALLOWED_EXTENSIONS)}")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="파일 크기는 20MB 이하여야 합니다.")

    content_type = EXTENSION_MAP.get(ext)
    if not content_type:
        raise HTTPException(status_code=400, detail="지원하지 않는 파일 형식입니다.")

    try:
        extracted_text = extract_text_from_file(file_bytes, content_type)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"텍스트 추출 실패: {str(e)}")

    result = mask_text(extracted_text)

    return {
        "filename": file.filename,
        "extracted_text": result["original"],
        "masked_text": result["masked"],
        "findings": result["findings"],
        "count": result["count"],
    }