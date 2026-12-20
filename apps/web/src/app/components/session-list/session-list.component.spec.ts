import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SessionService } from '../../services/session.service';
import { SessionListComponent } from './session-list.component';

it.each(['\r\n', '\n'])('imports both sessions when the backup uses %j line endings', async (newline) => {
  const saveSession = jest.fn(() => of({}));
  TestBed.configureTestingModule({
    imports: [SessionListComponent],
    providers: [{
      provide: SessionService,
      useValue: { listSessions: () => of([]), saveSession },
    }],
  });
  const fixture = TestBed.createComponent(SessionListComponent);
  fixture.detectChanges();

  const names = ['Last year', 'This year'];
  const backup = names.map(name => [
    `Session: ${name}`,
    'Date: 2026-12-20',
    'Participants: Alice, Bob',
    '',
    'Pairs:',
    'Alice (fox) -> Bob (owl)',
    'Bob (owl) -> Alice (fox)',
  ].join(newline)).join(['', '', '---', '', ''].join(newline));
  const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type=file]');
  Object.defineProperty(input, 'files', { value: [new File([backup], 'sessions.txt')] });
  const reader = new FileReader();
  const finished = new Promise<void>(resolve => reader.addEventListener('loadend', () => resolve()));
  jest.spyOn(window, 'FileReader').mockImplementationOnce(() => reader);
  try {
    input.dispatchEvent(new Event('change'));
    await finished;
    const pairs = JSON.stringify([
      { giver: 'Alice', giverId: 'fox', receiver: 'Bob', receiverId: 'owl' },
      { giver: 'Bob', giverId: 'owl', receiver: 'Alice', receiverId: 'fox' },
    ]);
    expect(saveSession.mock.calls).toEqual(names.map(name => [name, ['Alice', 'Bob'], pairs, '2026-12-20']));
  } finally {
    jest.restoreAllMocks();
  }
});

it('copies one line per recipient with the real name of their giver', async () => {
  const session = {
    name: 'December',
    createdAt: '2026-12-20',
    participants: ['Alice', 'Bob', 'Carol'],
    pairs: JSON.stringify([
      { giver: 'Carol', giverId: 'fox', receiver: 'Bob', receiverId: 'owl' },
      { giver: 'Alice', giverId: 'red panda', receiver: 'Carol', receiverId: 'fox' },
      { giver: 'Bob', giverId: 'owl', receiver: 'Alice', receiverId: 'red panda' },
    ]),
  };
  TestBed.configureTestingModule({
    imports: [SessionListComponent],
    providers: [{
      provide: SessionService,
      useValue: { listSessions: () => of([session]), parsePairs: JSON.parse },
    }],
  });
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  try {
    const fixture = TestBed.createComponent(SessionListComponent);
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button[title="Copy session overview to clipboard"]');
    expect(button.textContent?.trim()).toBe('Export');
    button.click();
    expect(writeText).toHaveBeenCalledWith([
      'Bob tu ai primit cadou de la Carol',
      'Carol tu ai primit cadou de la Alice',
      'Alice tu ai primit cadou de la Bob',
    ].join('\n'));
    await Promise.resolve();
    fixture.detectChanges();
    expect(button.textContent?.trim()).toBe('Copied!');
  } finally {
    Reflect.deleteProperty(navigator, 'clipboard');
  }
});
