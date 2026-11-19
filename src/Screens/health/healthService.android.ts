import {
  aggregateRecord,
  getSdkStatus,
  initialize,
  insertRecords,
  Permission,
  readRecords,
  RecordingMethod,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

import type {HealthService, StepSample} from './healthService';

const requiredPermissions: Permission[] = [
  {accessType: 'read', recordType: 'Steps'},
  {accessType: 'write', recordType: 'Steps'},
];

function startOfDay(day: Date): Date {
  const d = new Date(day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(day: Date): Date {
  const d = startOfDay(day);
  d.setDate(d.getDate() + 1);
  return d;
}

const healthService: HealthService = {
  providerName: 'Health Connect',

  async connect() {
    const status = await getSdkStatus();
    if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE) {
      throw new Error('Health Connect is not available on this device.');
    }
    if (
      status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED
    ) {
      throw new Error(
        'Please install or update Health Connect from the Play Store.',
      );
    }

    if (!(await initialize())) {
      throw new Error('Could not initialize Health Connect.');
    }

    const granted = await requestPermission(requiredPermissions);
    const missing = requiredPermissions.filter(
      required =>
        !granted.some(
          p =>
            'recordType' in p &&
            p.recordType === required.recordType &&
            p.accessType === required.accessType,
        ),
    );
    if (missing.length > 0) {
      throw new Error(
        'Health Connect permission to read and write steps was not granted.',
      );
    }
  },

  async getDaySteps(day, {excludeManual = false} = {}) {
    const start = startOfDay(day);
    const end = endOfDay(day);
    // Aggregation de-duplicates overlapping data from multiple apps.
    const result = await aggregateRecord({
      recordType: 'Steps',
      timeRangeFilter: {
        operator: 'between',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      },
    });
    if (!excludeManual) {
      return result.COUNT_TOTAL;
    }
    // Health Connect can't aggregate by recording method, so subtract the
    // manually entered records from the de-duplicated total.
    const samples = await healthService.getStepSamples(start, end);
    const manual = samples
      .filter(s => s.isManual)
      .reduce((sum, s) => sum + s.count, 0);
    return Math.max(0, result.COUNT_TOTAL - manual);
  },

  async getStepSamples(start, end) {
    const samples: StepSample[] = [];
    let pageToken: string | undefined;
    do {
      const page = await readRecords('Steps', {
        timeRangeFilter: {
          operator: 'between',
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        },
        pageToken,
      });
      for (const r of page.records) {
        samples.push({
          count: r.count,
          start: new Date(r.startTime),
          end: new Date(r.endTime),
          source: r.metadata?.dataOrigin ?? 'unknown',
          isManual:
            r.metadata?.recordingMethod ===
            RecordingMethod.RECORDING_METHOD_MANUAL_ENTRY,
        });
      }
      pageToken = page.pageToken || undefined;
    } while (pageToken);
    return samples;
  },

  async saveSteps(count, start, end) {
    await insertRecords([
      {
        recordType: 'Steps',
        count,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        metadata: {
          recordingMethod: RecordingMethod.RECORDING_METHOD_MANUAL_ENTRY,
        },
      },
    ]);
  },
};

export default healthService;
