import { Component, computed, inject, input } from '@angular/core';
import { SessionModel } from '@secret-santa/shared';
import { SessionService } from '../../services/session.service';

@Component({
  selector: 'app-group-history',
  templateUrl: './group-history.component.html',
  styleUrl: './group-history.component.css',
})
export class GroupHistoryComponent {
  readonly sessions = input.required<SessionModel[]>();
  private readonly sessionService = inject(SessionService);

  readonly history = computed(() => {
    const draws = this.sessions().map(session => {
      const date = new Date(session.createdAt);
      const participants = new Set(session.participants);
      const pairs = this.sessionService.parsePairs(session.pairs);
      for (const { giver, receiver } of pairs) {
        participants.add(giver);
        participants.add(receiver);
      }
      return { name: session.name, participants, pairs, time: date.getTime(), year: date.getFullYear() };
    }).sort((a, b) => (b.time || 0) - (a.time || 0));

    const yearCounts = new Map<number, number>();
    for (const { year } of draws) {
      yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);
    }

    const names = new Set(draws.flatMap(draw => [...draw.participants]));
    const participants = [...names].sort((a, b) => a.localeCompare(b));
    const rows = participants.map(giver => {
      const giverDraws = draws.filter(draw => draw.participants.has(giver));
      const cells = participants.map(receiver => {
        if (giver === receiver) return '—';
        const shared = giverDraws.filter(draw => draw.participants.has(receiver));
        if (!shared.length) return 'No shared draw';
        const labels = shared
          .filter(draw => draw.pairs.some(pair => pair.giver === giver && pair.receiver === receiver))
          .map(({ year, name }) => Number.isFinite(year) && yearCounts.get(year) === 1 ? String(year) : name);
        return labels.join(', ') || 'Never';
      });
      return { giver, cells };
    });
    return { participants, rows };
  });
}
