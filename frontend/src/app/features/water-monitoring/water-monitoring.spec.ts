import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WaterMonitoring } from './water-monitoring';

describe('WaterMonitoring', () => {
  let component: WaterMonitoring;
  let fixture: ComponentFixture<WaterMonitoring>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WaterMonitoring],
    }).compileComponents();

    fixture = TestBed.createComponent(WaterMonitoring);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
