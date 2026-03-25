from sqlalchemy import Column, Integer, String, Float, DateTime
from database.db import Base
from datetime import datetime

class Motor(Base):
    __tablename__ = "motors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    category = Column(String) # e.g., 'DC Motor 12V'
    description = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    motor_id = Column(Integer, index=True)
    filename = Column(String) # 'vibration_1.csv'
    file_type = Column(String) # 'csv' or 'wav'
    label = Column(String) # 'Normal', 'Loose', 'Misaligned', 'Bearing Fault'
    created_at = Column(DateTime, default=datetime.utcnow)

class MLModel(Base):
    __tablename__ = "models"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    model_type = Column(String) # 'RandomForest', 'IsolationForest'
    task_type = Column(String) # 'Classification', 'Anomaly Detection'
    status = Column(String, default="Training") # 'Training', 'Ready', 'Failed'
    accuracy = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
