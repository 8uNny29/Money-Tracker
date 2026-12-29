import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { monthOffsetFor, monthRange, formatMonthName, formatMonthYear } from '@/src/lib/date';
import { AppText, Button, Sheet, useThemeColors } from '@/src/ui';

type MonthSwitcherProps = {
  offset: number;
  onChange: (offset: number) => void;
};

export function MonthSwitcher({ offset, onChange }: MonthSwitcherProps) {
  const [open, setOpen] = useState(false);
  const current = monthRange(offset);
  const [year, setYear] = useState(current.year);
  const colors = useThemeColors();
  const months = useMemo(() => Array.from({ length: 12 }, (_, month) => month), []);

  useEffect(() => {
    setYear(current.year);
  }, [current.year]);

  const openPicker = () => {
    setYear(current.year);
    setOpen(true);
  };

  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between rounded-chip bg-surface-light dark:bg-surface-dark border border-hairline-light dark:border-hairline-dark p-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bulan sebelumnya"
          onPress={() => onChange(offset - 1)}
          className="w-11 min-h-[44px] items-center justify-center rounded-full active:opacity-60"
        >
          <Feather name="chevron-left" size={20} color={colors.muted} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pilih bulan"
          onPress={openPicker}
          className="flex-1 min-h-[44px] flex-row items-center justify-center active:opacity-60"
        >
          <AppText variant="body" className="font-semibold">
            {formatMonthYear(current.year, current.month)}
          </AppText>
          <Feather name="chevron-down" size={16} color={colors.muted} style={{ marginLeft: 6 }} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bulan berikutnya"
          disabled={offset >= 0}
          onPress={() => onChange(Math.min(0, offset + 1))}
          className={`w-11 min-h-[44px] items-center justify-center rounded-full active:opacity-60 ${
            offset >= 0 ? 'opacity-30' : ''
          }`}
        >
          <Feather name="chevron-right" size={20} color={colors.muted} />
        </Pressable>
      </View>

      <Sheet visible={open} onClose={() => setOpen(false)} title="Pilih bulan">
        <View className="flex-row items-center justify-between mb-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tahun sebelumnya"
            onPress={() => setYear(year - 1)}
            className="w-11 min-h-[44px] items-center justify-center rounded-full bg-surfaceAlt-light dark:bg-surfaceAlt-dark active:opacity-60"
          >
            <Feather name="chevron-left" size={18} color={colors.muted} />
          </Pressable>
          <AppText variant="subtitle" money>
            {year}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tahun berikutnya"
            onPress={() => setYear(year + 1)}
            className="w-11 min-h-[44px] items-center justify-center rounded-full bg-surfaceAlt-light dark:bg-surfaceAlt-dark active:opacity-60"
          >
            <Feather name="chevron-right" size={18} color={colors.muted} />
          </Pressable>
        </View>

        <View className="flex-row flex-wrap -mx-1 mb-2">
          {months.map((month) => {
            const targetOffset = monthOffsetFor(year, month);
            const isFuture = targetOffset > 0;
            const isActive = targetOffset === offset;
            return (
              <View key={month} className="w-1/3 px-1 mb-2">
                <Button
                  title={formatMonthName(month)}
                  size="sm"
                  variant={isActive ? 'primary' : 'secondary'}
                  disabled={isFuture}
                  onPress={() => {
                    onChange(targetOffset);
                    setOpen(false);
                  }}
                />
              </View>
            );
          })}
        </View>

        <Button
          title="Bulan ini"
          variant="ghost"
          size="sm"
          onPress={() => {
            onChange(0);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}
