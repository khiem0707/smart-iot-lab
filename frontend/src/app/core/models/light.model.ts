export type LightMode = 'MANUAL' | 'AUTO' | 'SCHEDULE' | 'EMERGENCY';
export type PowerState = 'ON' | 'OFF';

export interface Light {
  id: string;
  name: string;
  groupId: string;
  powerState: PowerState;
  brightness: number;
  mode: LightMode;
  online: boolean;
  voltage: number;
  current: number;
  powerW: number;
  energyKwhToday: number;
  savingKwhToday: number;
  faultCode?: string;
  lastSeen: string;
}