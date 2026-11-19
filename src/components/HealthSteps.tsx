import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import healthService from '../Screens/health/healthService';
import DateTimeField from './DateTimeField';

const {providerName} = healthService;

function oneHourAgo(): Date {
  return new Date(Date.now() - 60 * 60 * 1000);
}

function formatDay(date: Date): string {
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? 'today'
    : `on ${date.toLocaleDateString()}`;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function HealthSteps(): React.JSX.Element {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [daySteps, setDaySteps] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [startDate, setStartDate] = useState(oneHourAgo);
  const [endDate, setEndDate] = useState(() => new Date());

  // Shows the total for the day the selected range starts on.
  const loadDaySteps = useCallback((day: Date) => {
    healthService
      .getDaySteps(day)
      .then(setDaySteps)
      .catch(err => Alert.alert('Could not load steps', errorMessage(err)));
  }, []);

  useEffect(() => {
    healthService
      .connect()
      .then(() => setIsReady(true))
      .catch(err => setError(errorMessage(err)));
  }, []);

  useEffect(() => {
    if (isReady) {
      loadDaySteps(startDate);
    }
  }, [isReady, loadDaySteps, startDate]);

  const saveSteps = async () => {
    const value = parseInt(input, 10);
    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert('Invalid steps', 'Please enter a step count greater than 0.');
      return;
    }
    if (endDate <= startDate) {
      Alert.alert('Invalid time range', 'End time must be after start time.');
      return;
    }
    if (endDate > new Date()) {
      Alert.alert('Invalid time range', 'End time cannot be in the future.');
      return;
    }

    setIsSaving(true);
    try {
      await healthService.saveSteps(value, startDate, endDate);
    } catch (err) {
      Alert.alert('Save failed', errorMessage(err));
      return;
    } finally {
      setIsSaving(false);
    }
    setInput('');
    Alert.alert(
      'Saved',
      `${value} steps added from ${startDate.toLocaleString()} to ${endDate.toLocaleString()}.`,
    );
    loadDaySteps(startDate);
  };

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  if (!isReady) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
        <Text style={styles.label}>Connecting to {providerName}…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{providerName} Steps</Text>

      <Text style={styles.label}>Steps {formatDay(startDate)}</Text>
      <Text style={styles.count}>{daySteps ?? '–'}</Text>

      <View style={styles.pickerRow}>
        <Text style={styles.pickerLabel}>Start</Text>
        <DateTimeField
          value={startDate}
          maximumDate={new Date()}
          onChange={setStartDate}
        />
      </View>
      <View style={styles.pickerRow}>
        <Text style={styles.pickerLabel}>End</Text>
        <DateTimeField
          value={endDate}
          minimumDate={startDate}
          maximumDate={new Date()}
          onChange={setEndDate}
        />
      </View>

      <TextInput
        style={styles.input}
        value={input}
        onChangeText={setInput}
        placeholder="Enter steps to add"
        keyboardType="number-pad"
        returnKeyType="done"
        onSubmitEditing={saveSteps}
      />

      <Pressable
        style={[styles.button, isSaving && styles.buttonDisabled]}
        onPress={saveSteps}
        disabled={isSaving}>
        <Text style={styles.buttonText}>
          {isSaving ? 'Saving…' : `Add to ${providerName}`}
        </Text>
      </Pressable>

      <Pressable
        style={styles.secondaryButton}
        onPress={() => loadDaySteps(startDate)}>
        <Text style={styles.secondaryButtonText}>Refresh</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    alignItems: 'stretch',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
  count: {
    fontSize: 48,
    fontWeight: '700',
    marginBottom: 24,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerLabel: {
    fontSize: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#FF2D55',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#FF2D55',
    fontSize: 16,
  },
  error: {
    color: '#c00',
    fontSize: 16,
  },
});

export default HealthSteps;
