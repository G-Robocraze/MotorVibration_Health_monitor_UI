from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.analysis_routes import router as analysis_router
from api.dataset_routes import router as dataset_router
from api.motor_routes import router as motor_router
from api.prediction_routes import router as prediction_router
from api.training_routes import router as training_router
from api.usb_routes import router as usb_router
from db import init_db

init_db()

app = FastAPI(title="USB Motor Health Analysis Workstation")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(motor_router)
app.include_router(usb_router)
app.include_router(dataset_router)
app.include_router(training_router)
app.include_router(prediction_router)
app.include_router(analysis_router)


@app.get("/")
def root():
    return {
        "message": "USB Motor Health Analysis Workstation API is running",
        "transport": "USB Serial Only",
    }
