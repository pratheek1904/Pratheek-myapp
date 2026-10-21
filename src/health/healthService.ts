// Shared contract for the platform health services. Metro resolves
// healthService.ios.ts / healthService.android.ts at build time; this file is
// the fallback for other platforms and gives TypeScript the shared types.

export interface HealthService {
  /** Name shown in the UI, e.g. "Apple Health". */
  providerName: string;
  /** Checks availability and requests read/write access to steps. */
  connect(): Promise<void>;
  /** Total steps for the calendar day containing `day`. */
  getDaySteps(day: Date): Promise<number>;
  /** Records `count` steps between `start` and `end`. */
  saveSteps(count: number, start: Date, end: Date): Promise<void>;
}

const unsupported = (): Promise<never> =>
  Promise.reject(new Error('Health data is not available on this platform.'));

const healthService: HealthService = {
  providerName: 'Health',
  connect: unsupported,
  getDaySteps: unsupported,
  saveSteps: unsupported,
};

export default healthService;
