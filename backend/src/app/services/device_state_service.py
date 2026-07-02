from collections import deque
from datetime import datetime, timezone
from typing import Any


class DeviceStateService:
    def __init__(self) -> None:
        self.lights: dict[str, dict[str, Any]] = {}
        self.logs: deque[dict[str, Any]] = deque(maxlen=100)

    def update_light(self, light_id: str, payload: dict[str, Any], topic: str) -> None:
        self.lights[light_id] = payload
        self.add_log("MQTT", topic, f"Light {light_id} updated")

    def add_log(self, source: str, topic: str, message: str) -> None:
        self.logs.appendleft(
            {
                "time": datetime.now(timezone.utc).isoformat(),
                "source": source,
                "topic": topic,
                "message": message,
            }
        )

    def get_lights(self) -> list[dict[str, Any]]:
        return list(self.lights.values())

    def get_light(self, light_id: str) -> dict[str, Any] | None:
        return self.lights.get(light_id)

    def get_summary(self) -> dict[str, Any]:
        lights = self.get_lights()

        return {
            "totalLights": len(lights),
            "onlineLights": len([item for item in lights if item.get("online")]),
            "activeAlarms": len([item for item in lights if item.get("fault_code")]),
            "currentPowerW": round(sum(float(item.get("power_w", 0)) for item in lights), 2),
            "energyKwhToday": round(sum(float(item.get("energy_kwh_today", 0)) for item in lights), 3),
            "savingKwhToday": round(sum(float(item.get("saving_kwh_today", 0)) for item in lights), 3),
        }

    def get_logs(self) -> list[dict[str, Any]]:
        return list(self.logs)


device_state_service = DeviceStateService()