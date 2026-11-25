import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { monthOffsetFor, monthRange, formatMonthName, formatMonthYear } from '@/src/lib/date';
import { AppText, Button } from '@/src/ui';

type MonthSwitcherProps = {
  offset: number;
  onChange: (offset: number) => void;
};

export function MonthSwitcher({ offset, onChange }: MonthSwitcherProps) {
  const [expanded, setExpanded] = useState(false);
  const [year, setYear] = useState(() => monthRange(offset).year);
  const current = monthRange(offset);
  const months = useMemo(() => Array.from({ length: 12 }, (_, month) => month), []);

  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between">
        <Button
          title="‹"
          variant="secondary"
          onPress={() => onChange(offset - 1)}
          className="w-12"
          accessibilityLabel="Bulan sebelumnya"
        />
        <Button
          title={`${formatMonthYear(current.year, current.month)} ${expanded ? '▴' : '▾'}`}
          variant="ghost"
          onPress={() => {
            setYear(current.year);
            setExpanded((value) => !value);
          }}
          accessibilityLabel="Pilih bulan"
        />
        <Button
          title="›"
          variant="secondary"
          onPress={() => onChange(Math.min(0, offset + 1))}
          disabled={offset >= 0}
          className="w-12"
          accessibilityLabel="Bulan berikutnya"
        />
      </View>

      {expanded && (
        <View className="mt-3 border border-hairline-light dark:border-hairline-dark rounded-card p-3">
          <View className="flex-row items-center justify-between mb-3">
            <Button title="‹" variant="ghost" onPress={() => setYear(year - 1)} className="w-12" />
            <AppText variant="subtitle">{year}</AppText>
            <Button title="›" variant="ghost" onPress={() => setYear(year + 1)} className="w-12" />
          </View>
          <View className="flex-row flex-wrap">
            {months.map((month) => {
              const targetOffset = monthOffsetFor(year, month);
              const isFuture = targetOffset > 0;
              const isActive = targetOffset === offset;
              return (
                <View key={month} className="w-1/4 p-1">
                  <Button
                    title={formatMonthName(month)}
                    variant={isActive ? 'primary' : 'secondary'}
                    disabled={isFuture}
                    onPress={() => {
                      onChange(targetOffset);
                      setExpanded(false);
                    }}
                  />
                </View>
              );
            })}
          </View>
          <Button
            title="Bulan ini"
            variant="ghost"
            onPress={() => {
              onChange(0);
              setExpanded(false);
            }}
            className="mt-2"
          />
        </View>
      )}
    </View>
  );
}
