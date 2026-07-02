Tại thư mục frontend: npm start
    Cài đặt: npm install
    Cài zone.js nếu console báo lỗi: npm install zone.js
Docker tại thư mục gốc: docker compose up -d
    Kiểm tra container: docker compose ps
    Xem log MQTT: docker logs smart-iot-mqtt
Tạo môi trường ảo trong device-simulator: py -3 -m venv .venv
    Kích hoạt môi trường ảo: .venv\Scripts\activate.bat
    Cài thư viện: pip install -r requirements.txt
    Chạy: python main.py
Tạo môi trường ảo trong backend: py -3 -m venv .venv
    Kích hoạt môi trường ảo: .venv\Scripts\activate.bat
    Cài thư viện: pip install -r requirements.txt
    Chạy: uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 --app-dir src