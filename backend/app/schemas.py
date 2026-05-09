from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=64)
    password: str = Field(..., min_length=4, max_length=128)


class LoginUser(BaseModel):
    id: int
    username: str
    full_name: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: LoginUser


class SettingsBase(BaseModel):
    target_temperature: float = Field(..., ge=-30, le=30)
    safety_margin: float = Field(..., ge=0.1, le=10)
    alarm_high_temperature: float = Field(..., ge=-30, le=50)
    alarm_low_temperature: float = Field(..., ge=-50, le=10)
    low_pressure_threshold: float = Field(..., ge=0, le=200)
    compressor_cycle_minutes: int = Field(..., ge=1, le=240)


class SettingsUpdate(SettingsBase):
    pass


class SettingsRead(SettingsBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    updated_at: datetime


class ReadingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    cabinet_temperature: float
    ambient_temperature: float
    core_temperature: float
    pressure_kpa: float
    cooling_on: bool
    control_state: str
    note: str


class AlarmRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    category: str
    level: str
    message: str
    resolved: bool
    resolved_at: datetime | None


class OverviewResponse(BaseModel):
    settings: SettingsRead
    latest_reading: ReadingRead | None
    recent_readings: list[ReadingRead]
    active_alarms: list[AlarmRead]
    recent_alarms: list[AlarmRead]
    statistics: dict[str, float | int | str | None]
    control_hint: str


class ReadingCreateResponse(BaseModel):
    reading: ReadingRead
    active_alarms: list[AlarmRead]


class AlarmResolveResponse(BaseModel):
    ok: bool
