import { useEffect, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import { motion, useMotionReduced } from './motion';
import { useThemeColors } from './useThemeColors';

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

const PADDING = 4;

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: SegmentedControlProps<T>) {
  const [trackWidth, setTrackWidth] = useState(0);
  const colors = useThemeColors();
  const reduced = useMotionReduced();
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const position = useSharedValue(activeIndex);

  useEffect(() => {
    position.value = reduced ? activeIndex : withSpring(activeIndex, motion.spring);
  }, [activeIndex, position, reduced]);

  const segmentWidth = trackWidth > 0 ? trackWidth / options.length : 0;
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * segmentWidth }],
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(Math.max(0, event.nativeEvent.layout.width - PADDING * 2));
  };

  return (
    <View
      onLayout={handleLayout}
      className={`flex-row p-1 rounded-chip bg-surfaceAlt-light dark:bg-surfaceAlt-dark border border-hairline-light dark:border-hairline-dark ${className}`}
    >
      {trackWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: PADDING,
              bottom: PADDING,
              left: PADDING,
              width: segmentWidth,
              borderRadius: 999,
              backgroundColor: colors.accent,
            },
            indicatorStyle,
          ]}
        />
      )}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <PressableScale
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active }}
            haptic="selection"
            scaleTo={0.97}
            onPress={() => onChange(option.value)}
            className="flex-1 min-h-[40px] items-center justify-center rounded-chip"
          >
            <AppText
              variant="caption"
              tone={active ? 'inverse' : 'muted'}
              className={active ? 'font-semibold' : ''}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}
