import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { monthOffsetFor, monthRange, formatMonthName, formatMonthYear } from '@/src/lib/date';
import { AppText, Button, PressableScale, Sheet, useThemeColors } from '@/src/ui';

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
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Bulan sebelumnya"
          haptic="selection"
          scaleTo={0.92}
          onPress={() => onChange(offset - 1)}
          className="w-11 min-h-[44px] items-center justify-center rounded-full"
        >
          <Feather name="chevron-left" size={20} color={colors.muted} />
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Pilih bulan"
          haptic="selection"
          scaleTo={0.97}
          onPress={openPicker}
          className="flex-1 min-h-[44px] flex-row items-center justify-center"
        >
          <AppText variant="body" className="font-semibold">
            {formatMonthYear(current.year, current.month)}
          </AppText>
          <Feather name="chevron-down" size={16} color={colors.muted} style={{ marginLeft: 6 }} />
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Bulan berikutnya"
          disabled={offset >= 0}
          haptic="selection"
          scaleTo={0.92}
          onPress={() => onChange(Math.min(0, offset + 1))}
          className={`w-11 min-h-[44px] items-center justify-center rounded-full ${
            offset >= 0 ? 'opacity-30' : ''
          }`}
        >
          <Feather name="chevron-right" size={20} color={colors.muted} />
        </PressableScale>
      </View>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Pilih bulan"
        footer={
          <Button
            title="Bulan ini"
            variant="ghost"
            onPress={() => {
              onChange(0);
              setOpen(false);
            }}
          />
        }
      >
        <View className="flex-row items-center justify-between mb-3">
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Tahun sebelumnya"
            haptic="selection"
            scaleTo={0.92}
            onPress={() => setYear(year - 1)}
            className="w-11 min-h-[44px] items-center justify-center rounded-full bg-surfaceAlt-light dark:bg-surfaceAlt-dark"
          >
            <Feather name="chevron-left" size={18} color={colors.muted} />
          </PressableScale>
          <AppText variant="subtitle" money>
            {year}
          </AppText>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Tahun berikutnya"
            haptic="selection"
            scaleTo={0.92}
            onPress={() => setYear(year + 1)}
            className="w-11 min-h-[44px] items-center justify-center rounded-full bg-surfaceAlt-light dark:bg-surfaceAlt-dark"
          >
            <Feather name="chevron-right" size={18} color={colors.muted} />
          </PressableScale>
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
      </Sheet>
    </View>
  );
}
