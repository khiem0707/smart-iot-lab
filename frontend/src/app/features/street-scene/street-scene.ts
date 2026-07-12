import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Light } from '../../core/models/light.model';

@Component({
  selector: 'app-street-scene',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './street-scene.html',
  styleUrl: './street-scene.scss',
})
export class StreetScene {
  @Input() lights: Light[] = [];

  @Output() togglePower = new EventEmitter<Light>();
  @Output() brightnessChange = new EventEmitter<Light>();
  @Output() groupBrightnessChange = new EventEmitter<{
    groupId: string;
    brightness: number;
  }>();

  setGroupBrightness(groupId: string, brightness: number): void {
    this.groupBrightnessChange.emit({ groupId, brightness });
  }

  getLightOpacity(light: Light): number {
    if (!light.online || light.powerState === 'OFF') {
      return 0.08;
    }

    return Math.max(0.15, light.brightness / 100);
  }

  getLightStatus(light: Light): string {
    if (!light.online) {
      return 'Mất kết nối';
    }

    if (light.powerState === 'OFF') {
      return 'Đang tắt';
    }

    return `Đang sáng ${light.brightness}%`;
  }

  trackByLightId(index: number, light: Light): string {
    return light.id;
  }
}