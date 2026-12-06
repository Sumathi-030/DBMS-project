from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import auth, catalog, patterns, projects
from app.core.config import get_settings
from app.services.ai_service import AIServiceError

settings = get_settings()

app = FastAPI(title="StitchCraft AI API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(patterns.router)
app.include_router(catalog.router)


@app.exception_handler(AIServiceError)
def ai_error_handler(_: Request, exc: AIServiceError):
    return JSONResponse(status_code=502, content={"detail": str(exc)})


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
from fastapi.responses import RedirectResponse

@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse("/docs")
