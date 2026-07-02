import json
import os
import random
import time
from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from typing import Dict

from dotenv import load_dotenv
from paho.mqtt import client as mqtt


load_dotenv()

MQTT_HOST = os.getenv("MQTT_HOST", "localhost")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
SITE_ID = os.getenv("SITE_ID", "site-001")
PUBLISH_INTERVAL_SECONDS = int(os.getenv("PUBLISH_INTERVAL_SECONDS", "3"))

BASE_TOPIC = f"iot-lab/v1/{SITE_ID}"


@dataclass
class LightDevice:
    id: str
    name: str
    group_id: str
    power_state: str
    brightness: int
    mode: str
    online: bool
    voltage: float
    current: float
    power_w: float
    energy_kwh_today: float
    saving_kwh_today: float
    fault_code: str | None
    last_seen: str

    def recalculate(self) -> None:
        base_power_w = 150

        if not self.online:
            self.voltage = 0
            self.current = 0
            self.power_w = 0
            return

        if self.power_state == "OFF" or self.brightness <= 0:
            self.power_state = "OFF"
            self.brightness = 0
            self.power_w = 0
            self.current = 0
        else:
            self.power_state = "ON"
            self.power_w = round(base_power_w * self.brightness / 100, 2)
            self.current = round(self.power_w / self.voltage, 2)

        self.energy_kwh_today = round((self.power_w * 12) / 1000, 3)
        self.saving_kwh_today = round(((base_power_w - self.power_w) * 12) / 1000, 3)
        self.last_seen = now_iso()

    def telemetry_payload(self) -> dict:
        self.recalculate()
        payload = asdict(self)
        payload["timestamp"] = now_iso()
        payload["device_type"] = "LIGHT"
        return payload


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_lights() -> Dict[str, LightDevice]:
    lights = {}

    configs = [
        ("L001", "Light 01", "G01", 80, True, None),
        ("L002", "Light 02", "G01", 60, True, None),
        ("L003", "Light 03", "G01", 0, True, None),
        ("L004", "Light 04", "G02", 40, True, None),
        ("L005", "Light 05", "G02", 30, False, "OFFLINE"),
        ("L006", "Light 06", "G02", 100, True, None),
    ]

    for light_id, name, group_id, brightness, online, fault_code in configs:
        light = LightDevice(
            id=light_id,
            name=name,
            group_id=group_id,
            power_state="ON" if brightness > 0 else "OFF",
            brightness=brightness,
            mode="AUTO",
            online=online,
            voltage=220,
            current=0,
            power_w=0,
            energy_kwh_today=0,
            saving_kwh_today=0,
            fault_code=fault_code,
            last_seen=now_iso(),
        )
        light.recalculate()
        lights[light_id] = light

    return lights


lights = create_lights()


def topic_for_light(light_id: str, message_type: str) -> str:
    return f"{BASE_TOPIC}/light/{light_id}/{message_type}"


def publish_light_state(client: mqtt.Client, light: LightDevice) -> None:
    payload = light.telemetry_payload()

    telemetry_topic = topic_for_light(light.id, "telemetry")
    state_topic = topic_for_light(light.id, "state")

    client.publish(telemetry_topic, json.dumps(payload), qos=0, retain=False)
    client.publish(state_topic, json.dumps(payload), qos=0, retain=True)

    print(f"[PUB] {telemetry_topic} brightness={light.brightness}% power={light.power_w}W")


def publish_ack(client: mqtt.Client, light_id: str, command: dict, success: bool, message: str) -> None:
    ack_topic = topic_for_light(light_id, "ack")
    payload = {
        "device_id": light_id,
        "success": success,
        "command": command,
        "message": message,
        "timestamp": now_iso(),
    }
    client.publish(ack_topic, json.dumps(payload), qos=0, retain=False)
    print(f"[ACK] {ack_topic} success={success} message={message}")


def handle_light_command(client: mqtt.Client, light_id: str, command: dict) -> None:
    light = lights.get(light_id)

    if not light:
        publish_ack(client, light_id, command, False, "Light not found")
        return

    if not light.online:
        publish_ack(client, light_id, command, False, "Light is offline")
        return

    command_name = command.get("command")

    if command_name == "SET_POWER":
        power_state = command.get("power_state", "OFF")
        light.power_state = "ON" if power_state == "ON" else "OFF"
        if light.power_state == "ON" and light.brightness == 0:
            light.brightness = 70
        light.recalculate()
        publish_ack(client, light_id, command, True, "Power state updated")
        publish_light_state(client, light)
        return

    if command_name == "SET_BRIGHTNESS":
        brightness = int(command.get("brightness", 0))
        light.brightness = max(0, min(100, brightness))
        light.power_state = "ON" if light.brightness > 0 else "OFF"
        light.recalculate()
        publish_ack(client, light_id, command, True, "Brightness updated")
        publish_light_state(client, light)
        return

    if command_name == "SET_MODE":
        mode = command.get("mode", "AUTO")
        light.mode = mode
        light.recalculate()
        publish_ack(client, light_id, command, True, "Mode updated")
        publish_light_state(client, light)
        return

    publish_ack(client, light_id, command, False, "Unsupported command")


def handle_group_command(client: mqtt.Client, group_id: str, command: dict) -> None:
    command_name = command.get("command")

    if command_name != "SET_GROUP_BRIGHTNESS":
        print(f"[WARN] Unsupported group command: {command}")
        return

    brightness = int(command.get("brightness", 0))

    for light in lights.values():
        if light.group_id == group_id and light.online:
            light.brightness = max(0, min(100, brightness))
            light.power_state = "ON" if light.brightness > 0 else "OFF"
            light.recalculate()
            publish_light_state(client, light)

    ack_topic = f"{BASE_TOPIC}/lighting-group/{group_id}/ack"
    payload = {
        "group_id": group_id,
        "success": True,
        "command": command,
        "message": "Group brightness updated",
        "timestamp": now_iso(),
    }
    client.publish(ack_topic, json.dumps(payload), qos=0, retain=False)
    print(f"[ACK] {ack_topic} brightness={brightness}")


def on_connect(client: mqtt.Client, userdata, flags, reason_code, properties) -> None:
    print(f"[MQTT] Connected with reason_code={reason_code}")

    light_command_topic = f"{BASE_TOPIC}/light/+/command"
    group_command_topic = f"{BASE_TOPIC}/lighting-group/+/command"

    client.subscribe(light_command_topic)
    client.subscribe(group_command_topic)

    print(f"[SUB] {light_command_topic}")
    print(f"[SUB] {group_command_topic}")


def on_message(client: mqtt.Client, userdata, msg) -> None:
    topic = msg.topic
    raw_payload = msg.payload.decode("utf-8")

    print(f"[MSG] {topic} {raw_payload}")

    try:
        command = json.loads(raw_payload)
    except json.JSONDecodeError:
        print("[ERROR] Invalid JSON command")
        return

    parts = topic.split("/")

    if len(parts) < 6:
        print("[ERROR] Invalid topic")
        return

    device_type = parts[3]
    device_id = parts[4]
    message_type = parts[5]

    if message_type != "command":
        return

    if device_type == "light":
        handle_light_command(client, device_id, command)
        return

    if device_type == "lighting-group":
        handle_group_command(client, device_id, command)
        return


def simulate_random_changes() -> None:
    for light in lights.values():
        if not light.online:
            continue

        if light.mode == "AUTO" and random.random() < 0.08:
            delta = random.choice([-10, -5, 5, 10])
            light.brightness = max(20, min(100, light.brightness + delta))
            light.power_state = "ON"
            light.recalculate()


def main() -> None:
    client = mqtt.Client(
        mqtt.CallbackAPIVersion.VERSION2,
        client_id="device-simulator-light-001",
    )

    client.on_connect = on_connect
    client.on_message = on_message

    print(f"[START] Connecting to MQTT {MQTT_HOST}:{MQTT_PORT}")
    client.connect(MQTT_HOST, MQTT_PORT, keepalive=60)
    client.loop_start()

    try:
        while True:
            simulate_random_changes()

            for light in lights.values():
                publish_light_state(client, light)

            time.sleep(PUBLISH_INTERVAL_SECONDS)

    except KeyboardInterrupt:
        print("[STOP] Device simulator stopped")

    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()