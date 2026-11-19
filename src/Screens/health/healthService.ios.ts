import {NativeModules} from 'react-native';
import HealthKit, {
  AppleHealthKit as AppleHealthKitApi,
  HealthInputOptions,
  HealthKitPermissions,
  HealthObserver,
  HealthValue,
  HealthValueOptions,
} from 'react-native-health';

import type {HealthService, StepSample} from './healthService';

// Shape of each item getSamples returns for StepCount. `tracked` is false when
// the sample has HKMetadataKeyWasUserEntered set (added by hand in Health).
interface RawStepSample {
  quantity: number;
  tracked: boolean;
  sourceName: string;
  start: string;
  end: string;
}

// react-native-health copies the native module's methods with Object.assign,
// which copies nothing under the New Architecture (methods aren't enumerable).
// Call the native module directly and take only Constants from the package.
const AppleHealthKit = NativeModules.AppleHealthKit as AppleHealthKitApi;
const {Constants} = HealthKit;

const permissions: HealthKitPermissions = {
  permissions: {
    read: [Constants.Permissions.Steps],
    write: [Constants.Permissions.Steps],
  },
};

const healthService: HealthService = {
  providerName: 'Apple Health',

  connect() {
    return new Promise((resolve, reject) => {
      AppleHealthKit.initHealthKit(permissions, (err: string) => {
        if (err) {
          reject(new Error(`Could not connect to Apple Health: ${err}`));
          return;
        }
        resolve();
      });
    });
  },

  getDaySteps(day, {excludeManual = false} = {}) {
    const options: HealthInputOptions = {
      date: day.toISOString(),
      includeManuallyAdded: !excludeManual,
    };
    return new Promise(resolve => {
      AppleHealthKit.getStepCount(
        options,
        (err: string, result: HealthValue) => {
          // HealthKit returns an error when there are no samples for that day.
          resolve(err ? 0 : Math.round(result.value));
        },
      );
    });
  },

  getStepSamples(start, end) {
    const options: HealthInputOptions = {
      // "Walking" maps to HKQuantityTypeIdentifierStepCount natively.
      type: 'Walking' as HealthObserver,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      ascending: true,
    };
    return new Promise((resolve, reject) => {
      AppleHealthKit.getSamples(options, (err: string, results: unknown) => {
        if (err) {
          reject(new Error(String(err)));
          return;
        }
        resolve(
          (results as RawStepSample[]).map(
            (s): StepSample => ({
              count: Math.round(s.quantity),
              start: new Date(s.start),
              end: new Date(s.end),
              source: s.sourceName,
              isManual: !s.tracked,
            }),
          ),
        );
      });
    });
  },

  saveSteps(count, start, end) {
    const options: HealthValueOptions = {
      value: count,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    };
    return new Promise((resolve, reject) => {
      AppleHealthKit.saveSteps(options, (err: string) => {
        if (err) {
          reject(new Error(String(err)));
          return;
        }
        resolve();
      });
    });
  },
};

export default healthService;
