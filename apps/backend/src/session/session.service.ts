import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  ISessionRepository,
  Pair,
  SESSION_REPOSITORY_TOKEN,
  SessionModel,
} from '@secret-santa/shared';

@Injectable()
export class SessionService {
  constructor(
    @Inject(SESSION_REPOSITORY_TOKEN)
    private readonly sessionRepository: ISessionRepository,
  ) {}

  async generatePairs(participants: string[], start: string): Promise<string> {
    if (!Array.isArray(participants) || participants.length < 2 ||
        participants.some(name => typeof name !== 'string' || !name.trim()) ||
        new Set(participants).size !== participants.length || !participants.includes(start)) {
      throw new BadRequestException('Choose a start from at least two unique participants.');
    }
    const latest = await this.sessionRepository.findMostRecent();
    let previousPairs: Pair[] = [];
    if (latest) {
      try {
        previousPairs = JSON.parse(latest.pairs) as Pair[];
      } catch {
        previousPairs = [];
      }
    }
    const pairs = this.generatePairsWithConstraints(participants, previousPairs, start);
    return JSON.stringify(pairs);
  }

  async listSessions(): Promise<SessionModel[]> {
    return this.sessionRepository.findAll();
  }

  async getLatestSession(): Promise<SessionModel | null> {
    return this.sessionRepository.findMostRecent();
  }

  async deleteSession(name: string): Promise<void> {
    return this.sessionRepository.deleteByName(name);
  }

  async deleteAllSessions(): Promise<void> {
    return this.sessionRepository.deleteAll();
  }

  async saveSession(
    name: string,
    participants: string[],
    pairs: string,
    createdAt?: string,
  ): Promise<SessionModel> {
    const exists = await this.sessionRepository.existsByName(name);
    if (exists) {
      throw new BadRequestException(
        `A session with the name "${name}" already exists.`,
      );
    }

    const session: SessionModel = {
      name,
      createdAt: createdAt ?? new Date().toISOString(),
      pairs,
      participants,
    };

    return this.sessionRepository.save(session);
  }

  private generatePairsWithConstraints(
    participants: string[],
    previousPairs: Pair[],
    start: string,
  ): Pair[] {
    const idMap = this.generateUniqueIds(participants, previousPairs);
    const allowed = (giver: string, receiver: string) =>
      !previousPairs.some(p => p.giver === giver && p.receiver === receiver);

    // Try participants in random order, backtracking if the chain cannot close.
    const chain = [start];
    function extend(remaining: string[]): boolean {
      const last = chain[chain.length - 1];
      if (!remaining.length) return allowed(last, start);

      const choices = remaining.filter(name => allowed(last, name));
      while (choices.length) {
        const [next] = choices.splice(Math.floor(Math.random() * choices.length), 1);
        chain.push(next);
        if (extend(remaining.filter(name => name !== next))) return true;
        chain.pop();
      }
      return false;
    }

    if (!extend(participants.filter(name => name !== start))) {
      throw new BadRequestException('No complete chain avoids repeating previous pairs.');
    }

    return chain.map((giver, i) => {
      const receiver = chain[(i + 1) % chain.length];
      return {
        giver,
        receiver,
        giverId: idMap.get(giver) as string,
        receiverId: idMap.get(receiver) as string,
      };
    });
  }

  private static readonly ANIMAL_IDS = [
    'Marmota', 'Pisica', 'Suricata', 'Veverita', 'Capybara',
    'Panda rosu', 'Vulpe fennec', 'Chinchilla', 'Quokka', 'Axolotl',
  ];

  private generateUniqueIds(participants: string[], previousPairs: Pair[]): Map<string, string> {
    if (participants.length > SessionService.ANIMAL_IDS.length) {
      throw new BadRequestException(
        `Too many participants: maximum is ${SessionService.ANIMAL_IDS.length}.`,
      );
    }
    const previousAnimal = new Map(previousPairs.map((p) => [p.giver, p.giverId]));

    for (let attempt = 0; attempt < 100; attempt++) {
      const pool = [...SessionService.ANIMAL_IDS];
      const map = new Map<string, string>();
      let valid = true;

      for (const p of participants) {
        const available = pool.filter((a) => a !== previousAnimal.get(p));
        if (available.length === 0) { valid = false; break; }
        const animal = available[Math.floor(Math.random() * available.length)];
        pool.splice(pool.indexOf(animal), 1);
        map.set(p, animal);
      }

      if (valid) return map;
    }

    // Fallback: assign ignoring previous constraint rather than failing
    const pool = [...SessionService.ANIMAL_IDS];
    const map = new Map<string, string>();
    for (const p of participants) {
      const index = Math.floor(Math.random() * pool.length);
      map.set(p, pool.splice(index, 1)[0]);
    }
    return map;
  }
}
