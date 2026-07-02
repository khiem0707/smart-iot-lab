import json
from typing import Any

from paho.mqtt import client as mqtt

from app.core.config import BASE_TOPIC, MQTT_HOST, MQTT_PORT
from app.services.device_state_service import device_state_service


class MqttService:
    def __init__(self) -> None:
        self.client = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2,
            client_id="smart-iot-backend",
        )
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message

    def start(self) -> None:
        print(f"[MQTT] Connecting to {MQTT_HOST}:{MQTT_PORT}")
        self.client.connect(MQTT_HOST, MQTT_PORT, keepalive=60)
        self.client.loop_start()

    def stop(self) -> None:
        self.client.loop_stop()
        self.client.disconnect()

    def on_connect(self, client, userdata, flags, reason_code, properties) -> None:
        print(f"[MQTT] Connected reason_code={reason_code}")

        topics = [
            f"{BASE_TOPIC}/light/+/state",
            f"{BASE_TOPIC}/light/+/telemetry",
            f"{BASE_TOPIC}/light/+/ack",
        ]

        for topic in topics:
            client.subscribe(topic)
            print(f"[MQTT] Subscribed {topic}")

    def on_message(self, client, userdata, msg) -> None:
        topic = msg.topic
        raw_payload = msg.payload.decode("utf-8")

        try:
            payload = json.loads(raw_payload)
        except json.JSONDecodeError:
            device_state_service.add_log("MQTT", topic, "Invalid JSON payload")
            return

        parts = topic.split("/")
        if len(parts) < 6:
            return

        device_type = parts[3]
        device_id = parts[4]
        message_type = parts[5]

        if device_type == "light" and message_type in ["state", "telemetry"]:
            device_state_service.update_light(device_id, payload, topic)
            return

        if device_type == "light" and message_type == "ack":
            device_state_service.add_log("ACK", topic, json.dumps(payload, ensure_ascii=False))
            return

    def publish_light_command(self, light_id: str, command: dict[str, Any]) -> None:
        topic = f"{BASE_TOPIC}/light/{light_id}/command"
        self.client.publish(topic, json.dumps(command), qos=0, retain=False)
        device_state_service.add_log("API", topic, json.dumps(command, ensure_ascii=False))

    def publish_group_command(self, group_id: str, command: dict[str, Any]) -> None:
        topic = f"{BASE_TOPIC}/lighting-group/{group_id}/command"
        self.client.publish(topic, json.dumps(command), qos=0, retain=False)
        device_state_service.add_log("API", topic, json.dumps(command, ensure_ascii=False))


mqtt_service = MqttService()