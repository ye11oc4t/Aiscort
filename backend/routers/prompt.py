from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from utils.pii import mask_text, DEFAULT_TECHNIQUES, ENTITY_LABELS, TECHNIQUES

router = APIRouter(prefix="/prompt", tags=["prompt"])


class PromptRequest(BaseModel):
    text: str
    techniques: Optional[dict] = None


@router.post("/filter")
async def filter_prompt(req: PromptRequest):
    if not req.text.strip():
        return {"error": "텍스트를 입력해주세요."}
    techniques = req.techniques or DEFAULT_TECHNIQUES
    result = mask_text(req.text, techniques)
    return {
        "original": result["original"],
        "masked": result["masked"],
        "findings": result["findings"],
        "count": result["count"],
    }


@router.get("/config")
async def get_config():
    """엔티티 목록 + 기본 기법 반환"""
    return {
        "entities": [
            {"key": k, "label": v, "default": DEFAULT_TECHNIQUES.get(k, "masking")}
            for k, v in ENTITY_LABELS.items()
        ],
        "techniques": TECHNIQUES,
    }