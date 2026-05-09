from __future__ import annotations

import asyncio
import logging
import os

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from .auth import create_access_token, get_current_user, verify_password
from .db import Base, engine, get_db, session_scope, wait_for_database
from .models import AlarmRecord, SensorReading, SystemSettings, UserAccount
from .schemas import AlarmRead, LoginRequest, LoginResponse, OverviewResponse, ReadingCreateResponse, ReadingRead, SettingsRead, SettingsUpdate
from .service import (
    build_control_hint,
    ensure_initial_data,
    fetch_active_alarms,
    fetch_recent_alarms,
    fetch_recent_readings,
    generate_reading,
    get_or_create_settings,
    overview_statistics,
    sync_alarm_resolution,
    update_settings,
)


LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=LOG_LEVEL,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("cold-chain")


app = FastAPI(title="低温环境充气真空夹层藏冷冷源保温舱控制系统", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def serialize_settings(settings: SystemSettings) -> SettingsRead:
    return SettingsRead.model_validate(settings)


def serialize_reading(reading: SensorReading) -> ReadingRead:
    return ReadingRead.model_validate(reading)


def serialize_alarm(alarm: AlarmRecord) -> AlarmRead:
    return AlarmRead.model_validate(alarm)


def serialize_user(user: UserAccount) -> dict[str, object]:
    return {
        "id": user.id,
        "username": user.username,
        "full_name": user.full_name,
    }


@app.on_event("startup")
async def on_startup() -> None:
    logger.info("开始初始化数据库连接")
    wait_for_database()
    Base.metadata.create_all(bind=engine)
    with session_scope() as db:
        ensure_initial_data(db)
    logger.info("基础数据初始化完成")
    asyncio.create_task(background_sampler())


async def background_sampler() -> None:
    interval = int(os.getenv("SAMPLE_INTERVAL_SECONDS", "15"))
    while True:
        await asyncio.sleep(interval)
        try:
            with session_scope() as db:
                settings = get_or_create_settings(db)
                reading = generate_reading(db, settings)
                db.commit()
                logger.info(
                    "完成自动采样 | 舱温=%.1f℃ | 压力=%.1fkPa | 状态=%s",
                    reading.cabinet_temperature,
                    reading.pressure_kpa,
                    reading.control_state,
                )
        except Exception:
            logger.exception("自动采样失败")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    user = db.scalar(select(UserAccount).where(UserAccount.username == payload.username))
    if user is None or not user.is_active or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="用户名或密码不正确")
    return LoginResponse(
        access_token=create_access_token(user.username),
        user=serialize_user(user),
    )


@app.get("/api/auth/me")
def me(current_user: UserAccount = Depends(get_current_user)) -> dict[str, object]:
    return serialize_user(current_user)


@app.get("/api/overview", response_model=OverviewResponse)
def get_overview(
    db: Session = Depends(get_db),
    _: UserAccount = Depends(get_current_user),
) -> OverviewResponse:
    settings = get_or_create_settings(db)
    latest = fetch_recent_readings(db, 1)
    latest_item = latest[0] if latest else None
    recent_readings = list(reversed(fetch_recent_readings(db, 24)))
    active_alarms = fetch_active_alarms(db)
    recent_alarms = fetch_recent_alarms(db, 12)
    summary = overview_statistics(db)
    control_hint = build_control_hint(settings, latest_item)
    return OverviewResponse(
        settings=serialize_settings(settings),
        latest_reading=serialize_reading(latest_item) if latest_item else None,
        recent_readings=[serialize_reading(item) for item in recent_readings],
        active_alarms=[serialize_alarm(item) for item in active_alarms],
        recent_alarms=[serialize_alarm(item) for item in recent_alarms],
        statistics=summary,
        control_hint=control_hint,
    )


@app.post("/api/readings/sample", response_model=ReadingCreateResponse)
def create_sample(
    db: Session = Depends(get_db),
    _: UserAccount = Depends(get_current_user),
) -> ReadingCreateResponse:
    settings = get_or_create_settings(db)
    reading = generate_reading(db, settings)
    db.commit()
    return ReadingCreateResponse(
        reading=serialize_reading(reading),
        active_alarms=[serialize_alarm(item) for item in fetch_active_alarms(db)],
    )


@app.delete("/api/readings/{reading_id}")
def delete_reading(
    reading_id: int,
    db: Session = Depends(get_db),
    _: UserAccount = Depends(get_current_user),
) -> dict[str, bool]:
    reading = db.get(SensorReading, reading_id)
    if reading is None:
        raise HTTPException(status_code=404, detail="采样记录不存在")
    db.delete(reading)
    db.commit()
    return {"ok": True}


@app.get("/api/settings", response_model=SettingsRead)
def get_settings(
    db: Session = Depends(get_db),
    _: UserAccount = Depends(get_current_user),
) -> SettingsRead:
    return serialize_settings(get_or_create_settings(db))


@app.put("/api/settings", response_model=SettingsRead)
def save_settings(
    payload: SettingsUpdate,
    db: Session = Depends(get_db),
    _: UserAccount = Depends(get_current_user),
) -> SettingsRead:
    updated = update_settings(
        db,
        {
            "target_temperature": payload.target_temperature,
            "safety_margin": payload.safety_margin,
            "alarm_high_temperature": payload.alarm_high_temperature,
            "alarm_low_temperature": payload.alarm_low_temperature,
            "low_pressure_threshold": payload.low_pressure_threshold,
            "compressor_cycle_minutes": payload.compressor_cycle_minutes,
        },
    )
    return serialize_settings(updated)


@app.delete("/api/alarms/{alarm_id}")
def delete_alarm(
    alarm_id: int,
    db: Session = Depends(get_db),
    _: UserAccount = Depends(get_current_user),
) -> dict[str, bool]:
    alarm = db.get(AlarmRecord, alarm_id)
    if alarm is None:
        raise HTTPException(status_code=404, detail="告警记录不存在")
    db.delete(alarm)
    db.commit()
    return {"ok": True}


@app.post("/api/alarms/{alarm_id}/resolve")
def resolve_alarm(
    alarm_id: int,
    db: Session = Depends(get_db),
    _: UserAccount = Depends(get_current_user),
) -> dict[str, bool]:
    if not sync_alarm_resolution(db, alarm_id):
        raise HTTPException(status_code=404, detail="告警记录不存在")
    return {"ok": True}
