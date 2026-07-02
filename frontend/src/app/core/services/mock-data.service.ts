import { Injectable } from '@angular/core';
import { Light } from '../models/light.model';
import { WaterMeter } from '../models/water-meter.model';
import { Alarm } from '../models/alarm.model';
import { RealtimeLog } from '../models/realtime-log.model';
import { DashboardSummary } from '../models/dashboard.model';

@Injectable({
  providedIn: 'root',
})
export class MockDataService {
  getLights(): Light[] {
    return [
      this.light('L001', 'Đèn 01', 'G01', 'ON', 80, true),
      this.light('L002', 'Đèn 02', 'G01', 'ON', 60, true),
      this.light('L003', 'Đèn 03', 'G01', 'OFF', 0, true),
      this.light('L004', 'Đèn 04', 'G02', 'ON', 40, true),
      this.light('L005', 'Đèn 05', 'G02', 'ON', 30, false, 'OFFLINE'),
      this.light('L006', 'Đèn 06', 'G02', 'ON', 100, true),
    ];
  }

  getWaterMeters(): WaterMeter[] {
    return [
      {
        id: 'WM001',
        name: 'Đồng hồ nước 01',
        readingM3: 1250.45,
        flowLpm: 4.2,
        consumptionTodayM3: 1.35,
        reverseFlowLiter: 0,
        batteryPercent: 87,
        signalQuality: 92,
        leakDetected: false,
        magneticTamper: false,
        reverseFlowAlarm: false,
        online: true,
        lastReportTime: new Date().toISOString(),
      },
      {
        id: 'WM002',
        name: 'Đồng hồ nước 02',
        readingM3: 842.12,
        flowLpm: 0.8,
        consumptionTodayM3: 0.62,
        reverseFlowLiter: 2.4,
        batteryPercent: 18,
        signalQuality: 76,
        leakDetected: true,
        magneticTamper: false,
        reverseFlowAlarm: true,
        online: true,
        lastReportTime: new Date().toISOString(),
      },
    ];
  }

  getAlarms(): Alarm[] {
    return [
      {
        id: 'A001',
        deviceId: 'L005',
        deviceType: 'LIGHT',
        severity: 'HIGH',
        title: 'Đèn mất kết nối',
        message: 'Đèn L005 không gửi dữ liệu trong thời gian quy định.',
        createdAt: new Date().toISOString(),
        resolved: false,
      },
      {
        id: 'A002',
        deviceId: 'WM002',
        deviceType: 'WATER_METER',
        severity: 'CRITICAL',
        title: 'Nghi ngờ rò rỉ nước',
        message: 'Đồng hồ WM002 có lưu lượng nhỏ kéo dài và phát hiện nước chảy ngược.',
        createdAt: new Date().toISOString(),
        resolved: false,
      },
    ];
  }

  getRealtimeLogs(): RealtimeLog[] {
    return [
      {
        id: 'LOG001',
        time: new Date().toLocaleTimeString(),
        source: 'LIGHT-L001',
        topic: 'iot-lab/v1/site-001/light/L001/telemetry',
        message: 'brightness=80, power=120W',
      },
      {
        id: 'LOG002',
        time: new Date().toLocaleTimeString(),
        source: 'WATER-WM002',
        topic: 'iot-lab/v1/site-001/water-meter/WM002/reading',
        message: 'flow=0.8L/min, leakDetected=true',
      },
    ];
  }

  getDashboardSummary(): DashboardSummary {
    const lights = this.getLights();
    const waterMeters = this.getWaterMeters();
    const alarms = this.getAlarms();

    return {
      totalLights: lights.length,
      onlineLights: lights.filter((item) => item.online).length,
      activeAlarms: alarms.filter((item) => !item.resolved).length,
      currentPowerW: lights.reduce((sum, item) => sum + item.powerW, 0),
      energyKwhToday: lights.reduce((sum, item) => sum + item.energyKwhToday, 0),
      savingKwhToday: lights.reduce((sum, item) => sum + item.savingKwhToday, 0),
      waterConsumptionTodayM3: waterMeters.reduce(
        (sum, item) => sum + item.consumptionTodayM3,
        0
      ),
    };
  }

  private light(
    id: string,
    name: string,
    groupId: string,
    powerState: 'ON' | 'OFF',
    brightness: number,
    online: boolean,
    faultCode?: string
  ): Light {
    const basePower = 150;
    const powerW = powerState === 'ON' ? Math.round((basePower * brightness) / 100) : 0;

    return {
      id,
      name,
      groupId,
      powerState,
      brightness,
      mode: 'AUTO',
      online,
      voltage: online ? 220 : 0,
      current: online ? Number((powerW / 220).toFixed(2)) : 0,
      powerW,
      energyKwhToday: Number(((powerW * 12) / 1000).toFixed(2)),
      savingKwhToday: Number((((basePower - powerW) * 12) / 1000).toFixed(2)),
      faultCode,
      lastSeen: new Date().toISOString(),
    };
  }
}