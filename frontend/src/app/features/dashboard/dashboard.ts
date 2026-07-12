import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { interval, Subject, switchMap, takeUntil } from 'rxjs';

import { Alarm } from '../../core/models/alarm.model';
import { DashboardSummary } from '../../core/models/dashboard.model';
import { Light } from '../../core/models/light.model';
import { RealtimeLog } from '../../core/models/realtime-log.model';
import { WaterMeter } from '../../core/models/water-meter.model';
import { ApiService } from '../../core/services/api.service';
import { MockDataService } from '../../core/services/mock-data.service';
import { StreetScene } from '../street-scene/street-scene';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, StreetScene],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit, OnDestroy {
  summary: DashboardSummary = {
    totalLights: 0,
    onlineLights: 0,
    activeAlarms: 0,
    currentPowerW: 0,
    energyKwhToday: 0,
    savingKwhToday: 0,
    waterConsumptionTodayM3: 0,
  };

  lights: Light[] = [];
  waterMeters: WaterMeter[] = [];
  alarms: Alarm[] = [];
  logs: RealtimeLog[] = [];

  private destroy$ = new Subject<void>();

  constructor(
    private apiService: ApiService,
    private mockDataService: MockDataService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.waterMeters = this.mockDataService.getWaterMeters();
    this.alarms = this.mockDataService.getAlarms();

    this.loadDashboardData();

    interval(2000)
      .pipe(
        switchMap(() => this.apiService.getLights()),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (lights) => {
          console.log('Polling lights:', lights);
          this.lights = lights;
          this.loadSummaryAndLogs();
        },
        error: (error) => {
          console.error('Polling lights error:', error);
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleLight(light: Light): void {
    const nextState = light.powerState === 'ON' ? 'OFF' : 'ON';

    this.apiService.setLightPower(light.id, nextState).subscribe(() => {
      this.loadDashboardData();
    });
  }

  updateBrightness(light: Light): void {
    this.apiService.setLightBrightness(light.id, light.brightness).subscribe(() => {
      this.loadDashboardData();
    });
  }

  setGroupBrightness(groupId: string, brightness: number): void {
    this.apiService.setGroupBrightness(groupId, brightness).subscribe(() => {
      this.loadDashboardData();
    });
  }

  private loadDashboardData(): void {
    this.apiService.getLights().subscribe({
      next: (lights) => {
        console.log('Lights from API:', lights);
        this.lights = lights;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Cannot load lights:', error);
      },
    });

    this.loadSummaryAndLogs();
  }

  private loadSummaryAndLogs(): void {
    this.apiService.getSummary().subscribe({
      next: (summary) => {
        console.log('Summary from API:', summary);
        this.summary = {
          ...summary,
          waterConsumptionTodayM3: this.waterMeters.reduce(
            (sum, item) => sum + item.consumptionTodayM3,
            0
          ),
        };
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Cannot load summary:', error);
      },
    });

    this.apiService.getRealtimeLogs().subscribe({
      next: (logs) => {
        this.logs = logs.slice(0, 8);
      },
      error: (error) => {
        console.error('Cannot load realtime logs:', error);
      },
    });
  }
}