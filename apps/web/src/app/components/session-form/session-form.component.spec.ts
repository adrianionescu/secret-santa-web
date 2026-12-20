import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SessionService } from '../../services/session.service';
import { SessionFormComponent } from './session-form.component';

it('requires a start and clears the draw when the start changes', async () => {
  const participants = ['Alice', 'Bob'];
  const generatePairs = jest.fn(() => of({ participants, pairs: '[]' }));
  TestBed.configureTestingModule({
    imports: [SessionFormComponent],
    providers: [{
      provide: SessionService,
      useValue: { getLatestSession: () => of({ participants }), generatePairs, parsePairs: JSON.parse },
    }],
  });
  const fixture = TestBed.createComponent(SessionFormComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  const [alice, bob]: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('input[type="checkbox"]'));
  const button: HTMLButtonElement = fixture.nativeElement.querySelector('.btn-primary');
  expect(button.disabled).toBe(true);
  bob.click();
  fixture.detectChanges();
  button.click();
  expect(generatePairs).toHaveBeenCalledWith(participants, 'Bob');
  expect(fixture.componentInstance.generatedPairsJson).toBe('[]');
  alice.click();
  fixture.detectChanges();
  expect(alice.checked).toBe(true);
  expect(bob.checked).toBe(false);
  expect(fixture.componentInstance.generatedPairsJson).toBe('');
  alice.click();
  fixture.detectChanges();
  expect(button.disabled).toBe(true);
});
