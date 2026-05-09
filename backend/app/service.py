from __future__ import annotations

from datetime import datetime, timedelta
import os
import random

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from .auth import hash_password
from .models import AlarmRecord, SensorReading, SystemSettings, UserAccount


SAMPLE_INTERVAL_SECONDS = int(os.getenv("SAMPLE_INTERVAL_SECONDS", "15"))


def clamp(value: float, lower: float, upper: float) -> float:
    return max(lower, min(upper, value))


def get_or_create_settings(session: Session) -> SystemSettings:
    settings = session.scalar(select(SystemSettings).order_by(SystemSettings.id.asc()))
    if settings is None:
        settings = SystemSettings(
            target_temperature=0.0,
            safety_margin=1.0,
            alarm_high_temperature=5.0,
            alarm_low_temperature=-10.0,
            low_pressure_threshold=50.0,
            compressor_cycle_minutes=20,
        )
        session.add(settings)
        session.commit()
        session.refresh(settings)
    return settings


def latest_reading(session: Session) -> SensorReading | None:
    stmt = select(SensorReading).order_by(desc(SensorReading.created_at), desc(SensorReading.id))
    return session.scalar(stmt)


def fetch_recent_readings(session: Session, limit: int = 24) -> list[SensorReading]:
    stmt = select(SensorReading).order_by(desc(SensorReading.created_at), desc(SensorReading.id)).limit(limit)
    return list(session.scalars(stmt))


def fetch_recent_alarms(session: Session, limit: int = 20) -> list[AlarmRecord]:
    stmt = select(AlarmRecord).order_by(desc(AlarmRecord.created_at), desc(AlarmRecord.id)).limit(limit)
    return list(session.scalars(stmt))


def fetch_active_alarms(session: Session) -> list[AlarmRecord]:
    stmt = select(AlarmRecord).where(AlarmRecord.resolved.is_(False)).order_by(desc(AlarmRecord.created_at), desc(AlarmRecord.id))
    return list(session.scalars(stmt))


def create_alarm(session: Session, category: str, level: str, message: str) -> AlarmRecord | None:
    duplicate = session.scalar(
        select(AlarmRecord)
        .where(AlarmRecord.resolved.is_(False))
        .where(AlarmRecord.category == category)
        .where(AlarmRecord.message == message)
        .order_by(desc(AlarmRecord.created_at), desc(AlarmRecord.id))
    )
    if duplicate is not None:
        return None

    alarm = AlarmRecord(category=category, level=level, message=message, resolved=False)
    session.add(alarm)
    session.flush()
    return alarm


def evaluate_alarms(session: Session, reading: SensorReading, settings: SystemSettings) -> list[AlarmRecord]:
    alarms: list[AlarmRecord] = []

    if reading.cabinet_temperature >= settings.alarm_high_temperature:
        alarm = create_alarm(
            session,
            "温度超限",
            "严重",
            f"舱内温度已达 {reading.cabinet_temperature:.1f}℃，高于上限 {settings.alarm_high_temperature:.1f}℃。",
        )
        if alarm is not None:
            alarms.append(alarm)

    if reading.cabinet_temperature <= settings.alarm_low_temperature:
        alarm = create_alarm(
            session,
            "低温越限",
            "严重",
            f"舱内温度已降至 {reading.cabinet_temperature:.1f}℃，低于下限 {settings.alarm_low_temperature:.1f}℃。",
        )
        if alarm is not None:
            alarms.append(alarm)

    if reading.pressure_kpa <= settings.low_pressure_threshold:
        alarm = create_alarm(
            session,
            "压力过低",
            "警告",
            f"夹层压力仅 {reading.pressure_kpa:.1f}kPa，低于阈值 {settings.low_pressure_threshold:.1f}kPa。",
        )
        if alarm is not None:
            alarms.append(alarm)

    if reading.cooling_on and reading.pressure_kpa <= settings.low_pressure_threshold + 3:
        alarm = create_alarm(
            session,
            "制冷异常",
            "警告",
            "系统正在制冷，但压力恢复偏慢，请检查制冷机与气密状态。",
        )
        if alarm is not None:
            alarms.append(alarm)

    return alarms


def determine_control_state(current_temp: float, settings: SystemSettings, previous_state: bool) -> tuple[bool, str]:
    if current_temp > settings.target_temperature + settings.safety_margin:
        return True, "制冷中"
    if current_temp < settings.target_temperature - settings.safety_margin:
        return False, "待机中"
    return previous_state, "温控平衡"


def generate_reading(session: Session, settings: SystemSettings, created_at: datetime | None = None) -> SensorReading:
    previous = latest_reading(session)
    current_temp = previous.cabinet_temperature if previous is not None else settings.target_temperature + random.uniform(-1.8, 2.4)
    previous_cooling = previous.cooling_on if previous is not None else current_temp > settings.target_temperature
    cooling_on, control_state = determine_control_state(current_temp, settings, previous_cooling)

    ambient = previous.ambient_temperature if previous is not None else random.uniform(-2.5, 8.0)
    ambient = clamp(ambient + random.uniform(-0.4, 0.4), -25, 15)

    cooling_effect = -1.0 if cooling_on else 0.55
    ambient_effect = (ambient - current_temp) * 0.06
    drift = random.uniform(-0.14, 0.14)
    cabinet_temperature = clamp(current_temp + cooling_effect + ambient_effect + drift, -25, 20)
    core_temperature = clamp(cabinet_temperature - random.uniform(0.4, 0.9), -25, 20)
    pressure = previous.pressure_kpa if previous is not None else random.uniform(52, 76)
    pressure = clamp(pressure + (0.8 if not cooling_on else -0.5) + random.uniform(-1.2, 1.2), 35, 90)

    note = "自动采样"
    if cooling_on:
        note = "制冷机已进入运行状态"
    elif cabinet_temperature < settings.target_temperature:
        note = "温度回落，维持待机监测"

    reading = SensorReading(
        created_at=created_at or datetime.utcnow(),
        cabinet_temperature=round(cabinet_temperature, 1),
        ambient_temperature=round(ambient, 1),
        core_temperature=round(core_temperature, 1),
        pressure_kpa=round(pressure, 1),
        cooling_on=cooling_on,
        control_state=control_state,
        note=note,
    )
    session.add(reading)
    session.flush()
    evaluate_alarms(session, reading, settings)
    return reading


def seed_history(session: Session) -> None:
    settings = get_or_create_settings(session)

    if session.query(SensorReading).count() == 0:
        start = datetime.utcnow() - timedelta(hours=24)
        for index in range(48):
            stamp = start + timedelta(minutes=index * 30)
            generate_reading(session, settings, created_at=stamp)
        session.commit()

    if session.query(AlarmRecord).count() == 0:
        session.add(
            AlarmRecord(
                category="温度超限",
                level="严重",
                message="历史记录显示曾出现短时温度偏高，系统已完成自动恢复。",
                resolved=False,
            )
        )
        session.commit()


def ensure_initial_data(session: Session) -> None:
    get_or_create_settings(session)

    admin = session.scalar(select(UserAccount).where(UserAccount.username == "admin"))
    if admin is None:
        session.add(
            UserAccount(
                username="admin",
                password_hash=hash_password("123456"),
                full_name="系统管理员",
                is_active=True,
            )
        )
        session.commit()

    if session.query(SensorReading).count() == 0 or session.query(AlarmRecord).count() == 0:
        seed_history(session)


def build_control_hint(settings: SystemSettings, reading: SensorReading | None) -> str:
    if reading is None:
        return "系统已完成初始化，等待首条采样数据。"
    if reading.cabinet_temperature > settings.target_temperature + settings.safety_margin:
        return "当前温度偏高，系统会继续保持制冷，直到回到目标区间。"
    if reading.cabinet_temperature < settings.target_temperature - settings.safety_margin:
        return "当前温度偏低，系统已切换至待机，避免持续过冷。"
    if reading.pressure_kpa <= settings.low_pressure_threshold:
        return "压力已接近阈值，请重点关注夹层密封状态。"
    return "温度处于安全带内，系统保持稳定运行。"


def overview_statistics(session: Session) -> dict[str, float | int | str | None]:
    readings = list(session.scalars(select(SensorReading).order_by(desc(SensorReading.created_at)).limit(48)))
    if not readings:
        return {
            "近24小时采样数": 0,
            "平均舱温": None,
            "当前制冷状态": "无数据",
            "活跃告警数": 0,
        }

    latest = readings[0]
    recent_24h = [item for item in readings if item.created_at >= datetime.utcnow() - timedelta(hours=24)]
    avg_temp = round(sum(item.cabinet_temperature for item in recent_24h) / len(recent_24h), 1) if recent_24h else None
    active_alarms = session.query(AlarmRecord).filter(AlarmRecord.resolved.is_(False)).count()

    return {
        "近24小时采样数": len(recent_24h),
        "平均舱温": avg_temp,
        "当前制冷状态": latest.control_state,
        "活跃告警数": active_alarms,
    }


def sync_alarm_resolution(session: Session, alarm_id: int) -> bool:
    alarm = session.get(AlarmRecord, alarm_id)
    if alarm is None:
        return False
    alarm.resolved = True
    alarm.resolved_at = datetime.utcnow()
    session.commit()
    return True


def update_settings(session: Session, payload: dict) -> SystemSettings:
    settings = get_or_create_settings(session)
    for key, value in payload.items():
        setattr(settings, key, value)
    settings.updated_at = datetime.utcnow()
    session.commit()
    session.refresh(settings)
    return settings
