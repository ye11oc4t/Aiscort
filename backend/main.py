from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import prompt, file, image

app = FastAPI(
    title="AIscort API",
    description="멀티모달 LLM 대응 입력 데이터의 민감정보(PII) 및 프라이버시 필터",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(prompt.router)
app.include_router(file.router)
app.include_router(image.router)


@app.get("/health")
async def health():
    return {"status": "ok"}