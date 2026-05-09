from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class UserAccount(Base):
    __tablename__ = "user_accounts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    full_name: Mapped[str] = mapped_column(String(64), default="系统管理员")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class SystemSettings(Base):
    __tablename__ = "system_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    target_temperature: Mapped[float] = mapped_column(Float, default=0.0)
    safety_margin: Mapped[float] = mapped_column(Float, default=1.0)
    alarm_high_temperature: Mapped[float] = mapped_column(Float, default=5.0)
    alarm_low_temperature: Mapped[float] = mapped_column(Float, default=-10.0)
    low_pressure_threshold: Mapped[float] = mapped_column(Float, default=50.0)
    compressor_cycle_minutes: Mapped[int] = mapped_column(Integer, default=20)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)
    cabinet_temperature: Mapped[float] = mapped_column(Float, nullable=False)
    ambient_temperature: Mapped[float] = mapped_column(Float, nullable=False)
    core_temperature: Mapped[float] = mapped_column(Float, nullable=False)
    pressure_kpa: Mapped[float] = mapped_column(Float, nullable=False)
    cooling_on: Mapped[bool] = mapped_column(Boolean, default=False)
    control_state: Mapped[str] = mapped_column(String(32), default="待机中")
    note: Mapped[str] = mapped_column(String(255), default="")


class AlarmRecord(Base):
    __tablename__ = "alarm_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    level: Mapped[str] = mapped_column(String(32), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    resolved: Mapped[bool] = mapped_column(Boolean, default=False)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
