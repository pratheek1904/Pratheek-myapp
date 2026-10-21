import {NativeModules} from 'react-native';
import HealthKit, {
  AppleHealthKit as AppleHealthKitApi,
  HealthInputOptions,
  HealthKitPermissions,
  HealthValue,
  HealthValueOptions,
} from 'react-native-health';

import type {HealthService} from './healthService';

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

  getDaySteps(day) {
    const options: HealthInputOptions = {
      date: day.toISOString(),
      includeManuallyAdded: true,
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
