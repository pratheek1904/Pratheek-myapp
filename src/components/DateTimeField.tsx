import React from 'react';
import {Platform, Pressable, StyleSheet, Text} from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';

type Props = {
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
};

function clamp(date: Date, min?: Date, max?: Date): Date {
  if (min && date < min) {
    return min;
  }
  if (max && date > max) {
    return max;
  }
  return date;
}

// iOS has a combined date+time picker. Android doesn't, so there we open the
// date dialog followed by the time dialog. Android's time dialog ignores
// min/max, so the result is clamped.
function DateTimeField({
  value,
  onChange,
  minimumDate,
  maximumDate,
}: Props): React.JSX.Element {
  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        value={value}
        mode="datetime"
        display="compact"
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onChange={(_, date) => date && onChange(date)}
      />
    );
  }

  const openPicker = () => {
    DateTimePickerAndroid.open({
      value,
      mode: 'date',
      minimumDate,
      maximumDate,
      onChange: (dateEvent, date) => {
        if (dateEvent.type !== 'set' || !date) {
          return;
        }
        DateTimePickerAndroid.open({
          value: date,
          mode: 'time',
          onChange: (timeEvent, dateTime) => {
            if (timeEvent.type !== 'set' || !dateTime) {
              return;
            }
            onChange(clamp(dateTime, minimumDate, maximumDate));
          },
        });
      },
    });
  };

  return (
    <Pressable style={styles.field} onPress={openPicker}>
      <Text style={styles.text}>{value.toLocaleString()}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  text: {
    fontSize: 16,
  },
});

export default DateTimeField;
