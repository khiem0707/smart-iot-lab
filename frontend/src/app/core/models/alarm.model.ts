export type AlarmSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Alarm {
  id: string;
  deviceId: string;
  deviceType: 'LIGHT' | 'SENSOR' | 'CAMERA' | 'WATER_METER';
  severity: AlarmSeverity;
  title: string;
  message: string;
  createdAt: string;
  resolved: boolean;
}