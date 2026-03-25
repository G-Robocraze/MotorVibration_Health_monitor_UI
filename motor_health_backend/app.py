from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database.db import engine, Base
from database.models import Motor, Dataset, MLModel
from routes import motor, dataset, model, inference

# Initialize database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Motor Health Predictive Maintenance API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(motor.router)
app.include_router(dataset.router)
app.include_router(model.router)
app.include_router(inference.router)

@app.get("/")
def root():
    return {"message": "Motor Health API is running"}
