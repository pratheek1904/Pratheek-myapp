// Shared contract for the platform health services. Metro resolves
// healthService.ios.ts / healthService.android.ts at build time; this file is
// the fallback for other platforms and gives TypeScript the shared types.

export interface StepSample {
  count: number;
  start: Date;
  end: Date;
  /** App or device that wrote the sample, e.g. "Health" or "iPhone". */
  source: string;
  /** True when the user typed the steps in by hand rather than a sensor recording them. */
  isManual: boolean;
}

export interface DayStepsOptions {
  /** Leave out steps the user entered by hand. Defaults to false. */
  excludeManual?: boolean;
}

export interface HealthService {
  /** Name shown in the UI, e.g. "Apple Health". */
  providerName: string;
  /** Checks availability and requests read/write access to steps. */
  connect(): Promise<void>;
  /** Total steps for the calendar day containing `day`. */
  getDaySteps(day: Date, options?: DayStepsOptions): Promise<number>;
  /** Individual step samples between `start` and `end`, flagged manual or not. */
  getStepSamples(start: Date, end: Date): Promise<StepSample[]>;
  /** Records `count` steps between `start` and `end`. */
  saveSteps(count: number, start: Date, end: Date): Promise<void>;
}

const unsupported = (): Promise<never> =>
  Promise.reject(new Error('Health data is not available on this platform.'));

const healthService: HealthService = {
  providerName: 'Health',
  connect: unsupported,
  getDaySteps: unsupported,
  getStepSamples: unsupported,
  saveSteps: unsupported,
};

export default healthService;
