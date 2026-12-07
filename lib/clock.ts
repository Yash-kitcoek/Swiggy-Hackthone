// Injectable clock for time travel in demo mode

export interface Clock {
  now(): Date;
}

class RealClock implements Clock {
  now(): Date {
    return new Date();
  }
}

class MockClock implements Clock {
  private currentTime: Date;

  constructor(initialTime?: Date) {
    this.currentTime = initialTime || new Date();
  }

  now(): Date {
    return new Date(this.currentTime);
  }

  setTime(time: Date): void {
    this.currentTime = time;
  }

  advance(ms: number): void {
    this.currentTime = new Date(this.currentTime.getTime() + ms);
  }

  advanceToDate(date: Date): void {
    this.currentTime = date;
  }
}

let globalClock: Clock = new RealClock();
let mockClockInstance: MockClock | null = null;

export function getClock(): Clock {
  return globalClock;
}

export function useMockClock(initialTime?: Date): MockClock {
  mockClockInstance = new MockClock(initialTime);
  globalClock = mockClockInstance;
  return mockClockInstance;
}

export function useRealClock(): void {
  globalClock = new RealClock();
  mockClockInstance = null;
}

export function getMockClock(): MockClock | null {
  return mockClockInstance;
}

// Helper to check if current time is past a deadline
export function isPast(deadline: Date, clock: Clock = getClock()): boolean {
  return clock.now() > deadline;
}

// Helper to check if current time is before a deadline
export function isBefore(deadline: Date, clock: Clock = getClock()): boolean {
  return clock.now() < deadline;
}
