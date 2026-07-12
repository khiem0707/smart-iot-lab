import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StreetScene } from './street-scene';

describe('StreetScene', () => {
  let component: StreetScene;
  let fixture: ComponentFixture<StreetScene>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StreetScene],
    }).compileComponents();

    fixture = TestBed.createComponent(StreetScene);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
