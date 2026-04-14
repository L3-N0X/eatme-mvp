import React from 'react';
import DateTimePicker from 'react-native-ui-datepicker';
import dayjs from 'dayjs';

export function ThemedDatePicker({ value, onChange }: { value: Date; onChange: (date: Date) => void }) {
  return (
    <DateTimePicker
      mode="single"
      date={value}
      onChange={(params) => {
        if (params.date) {
          onChange(dayjs(params.date).toDate());
        }
      }}
      styles={{
        header: { padding: 10 },
        month_selector_label: { color: '#283618', fontWeight: 'bold' },
        year_selector_label: { color: '#283618', fontWeight: 'bold' },
        weekday_label: { color: '#6c584c' },
        day_label: { color: '#283618' },
        selected: { backgroundColor: '#283618', borderRadius: 10 },
        selected_label: { color: '#f0ead2' },
        today: { borderWidth: 1, borderColor: '#a98467', borderRadius: 10 },
        today_label: { color: '#283618' },
        button_prev_image: { tintColor: '#283618' },
        button_next_image: { tintColor: '#283618' },
      }}
    />
  );
}
