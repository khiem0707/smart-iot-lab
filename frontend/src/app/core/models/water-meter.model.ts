export interface WaterMeter {
  id: string;
  name: string;
  readingM3: number;
  flowLpm: number;
  consumptionTodayM3: number;
  reverseFlowLiter: number;
  batteryPercent: number;
  signalQuality: number;
  leakDetected: boolean;
  magneticTamper: boolean;
  reverseFlowAlarm: boolean;
  online: boolean;
  lastReportTime: string;
}