import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RealtimeLog } from './realtime-log';

describe('RealtimeLog', () => {
  let component: RealtimeLog;
  let fixture: ComponentFixture<RealtimeLog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RealtimeLog],
    }).compileComponents();

    fixture = TestBed.createComponent(RealtimeLog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
