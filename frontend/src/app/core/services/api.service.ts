import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { DashboardSummary } from '../models/dashboard.model';
import { Light } from '../models/light.model';
import { RealtimeLog } from '../models/realtime-log.model';

const API_BASE_URL = 'http://localhost:8000/api';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  constructor(private http: HttpClient) {}

  getLights(): Observable<Light[]> {
    return this.http.get<any[]>(`${API_BASE_URL}/lights`).pipe(
      map((items) => items.map((item) => this.mapLight(item)))
    );
  }

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<any>(`${API_BASE_URL}/summary`).pipe(
      map((item) => ({
        totalLights: item.totalLights ?? 0,
        onlineLights: item.onlineLights ?? 0,
        activeAlarms: item.activeAlarms ?? 0,
        currentPowerW: item.currentPowerW ?? 0,
        energyKwhToday: item.energyKwhToday ?? 0,
        savingKwhToday: item.savingKwhToday ?? 0,
        waterConsumptionTodayM3: 0,
      }))
    );
  }

  getRealtimeLogs(): Observable<RealtimeLog[]> {
    return this.http.get<any[]>(`${API_BASE_URL}/realtime-logs`).pipe(
      map((items) =>
        items.map((item, index) => ({
          id: `${index}-${item.time}`,
          time: new Date(item.time).toLocaleTimeString(),
          source: item.source,
          topic: item.topic,
          message: item.message,
        }))
      )
    );
  }

  setLightBrightness(lightId: string, brightness: number): Observable<any> {
    return this.http.post(`${API_BASE_URL}/lights/${lightId}/brightness`, {
      brightness,
    });
  }

  setLightPower(lightId: string, powerState: 'ON' | 'OFF'): Observable<any> {
    return this.http.post(`${API_BASE_URL}/lights/${lightId}/power`, {
      power_state: powerState,
    });
  }

  setGroupBrightness(groupId: string, brightness: number): Observable<any> {
    return this.http.post(`${API_BASE_URL}/groups/${groupId}/brightness`, {
      brightness,
    });
  }

  private mapLight(item: any): Light {
    return {
      id: item.id,
      name: item.name,
      groupId: item.group_id,
      powerState: item.power_state,
      brightness: item.brightness,
      mode: item.mode,
      online: item.online,
      voltage: item.voltage,
      current: item.current,
      powerW: item.power_w,
      energyKwhToday: item.energy_kwh_today,
      savingKwhToday: item.saving_kwh_today,
      faultCode: item.fault_code,
      lastSeen: item.last_seen,
    };
  }
}