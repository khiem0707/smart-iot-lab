from fastapi import APIRouter, HTTPException

from app.mqtt.mqtt_service import mqtt_service
from app.services.device_state_service import device_state_service

router = APIRouter()


@router.get("/health")
def health() -> dict:
    return {"status": "ok"}


@router.get("/lights")
def get_lights() -> list[dict]:
    return device_state_service.get_lights()


@router.get("/lights/{light_id}")
def get_light(light_id: str) -> dict:
    light = device_state_service.get_light(light_id)
    if not light:
        raise HTTPException(status_code=404, detail="Light not found")
    return light


@router.get("/summary")
def get_summary() -> dict:
    return device_state_service.get_summary()


@router.get("/realtime-logs")
def get_realtime_logs() -> list[dict]:
    return device_state_service.get_logs()


@router.post("/lights/{light_id}/brightness")
def set_light_brightness(light_id: str, payload: dict) -> dict:
    brightness = int(payload.get("brightness", 0))
    brightness = max(0, min(100, brightness))

    command = {
        "command": "SET_BRIGHTNESS",
        "brightness": brightness,
    }

    mqtt_service.publish_light_command(light_id, command)
    return {"success": True, "lightId": light_id, "command": command}


@router.post("/lights/{light_id}/power")
def set_light_power(light_id: str, payload: dict) -> dict:
    power_state = payload.get("power_state", "OFF")
    power_state = "ON" if power_state == "ON" else "OFF"

    command = {
        "command": "SET_POWER",
        "power_state": power_state,
    }

    mqtt_service.publish_light_command(light_id, command)
    return {"success": True, "lightId": light_id, "command": command}


@router.post("/groups/{group_id}/brightness")
def set_group_brightness(group_id: str, payload: dict) -> dict:
    brightness = int(payload.get("brightness", 0))
    brightness = max(0, min(100, brightness))

    command = {
        "command": "SET_GROUP_BRIGHTNESS",
        "brightness": brightness,
    }

    mqtt_service.publish_group_command(group_id, command)
    return {"success": True, "groupId": group_id, "command": command}