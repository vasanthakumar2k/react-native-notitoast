import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {
  ImageSourcePropType,
  LayoutChangeEvent,
  PanResponderGestureState,
} from 'react-native';
import { GlassLayer, hasRealBlur, withAlpha } from './glass';
import { defaultDurations, palettes, typeColors, typeGlyphs } from './theme';
import type { ToastAppearance, ToastConfig, ToastData } from './types';

interface Props {
  toast: ToastData;
  config: ToastConfig;
  scheme: 'light' | 'dark';
  topOffset: number;
  bottomOffset: number;
  onExited: () => void;
}

/** Per-toast values win over provider values, but `undefined` never overrides. */
function mergeAppearance(
  base: ToastAppearance,
  over: ToastAppearance
): ToastAppearance {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(over)) {
    if (value !== undefined) out[key] = value;
  }
  return out as ToastAppearance;
}

function ToastItemImpl({
  toast,
  config,
  scheme,
  topOffset,
  bottomOffset,
  onExited,
}: Props) {
  const o = mergeAppearance(config, toast);
  const type = toast.type ?? 'info';
  const isTop = (o.position ?? 'top') === 'top';
  const duration =
    toast.duration ??
    config.durations?.[type] ??
    config.duration ??
    defaultDurations[type];
  const showProgress = o.showProgress ?? false;
  const variant = o.variant ?? 'default';
  const filled = variant === 'filled';
  const accent = toast.accentColor ?? config.colors?.[type] ?? typeColors[type];
  const palette = palettes[scheme];
  const glyph = typeGlyphs[type];

  // Colors
  const onFilled = type === 'warning' ? '#111827' : '#FFFFFF';
  const glass = o.glassEffect ?? false;
  // One even frosted tint, like a sheet of glass. With a real blur it can be very transparent; without it the tint is
  // denser so the text stays readable.
  const blurred = hasRealBlur();
  const glassBg = filled
    ? withAlpha(accent, blurred ? 0.55 : 0.85)
    : scheme === 'dark'
      ? blurred
        ? 'rgba(20,22,26,0.28)'
        : 'rgba(40,44,52,0.78)'
      : blurred
        ? 'rgba(255,255,255,0.22)'
        : 'rgba(255,255,255,0.66)';
  const cardBg =
    o.backgroundColor ?? (glass ? glassBg : filled ? accent : palette.card);
  // Glass gets one hairline border, the same on every edge, so the card stays a single pane.
  const borderColor =
    o.borderColor ??
    (glass
      ? scheme === 'dark'
        ? 'rgba(255,255,255,0.18)'
        : 'rgba(255,255,255,0.45)'
      : filled
        ? 'transparent'
        : palette.border);
  const titleColor = o.titleColor ?? (filled ? onFilled : palette.title);
  const messageColor = o.messageColor ?? (filled ? onFilled : palette.message);
  const badgeBg = filled ? onFilled : accent;
  const badgeGlyph = filled ? accent : '#FFFFFF';

  // Layout pieces
  const imagePosition = o.imagePosition ?? 'right';
  const showIcon = o.showIcon ?? true;
  const leftImage: ImageSourcePropType | undefined =
    (imagePosition === 'left' ? toast.image : undefined) ??
    toast.icon ??
    o.appIcon;
  const rightImage = imagePosition === 'right' ? toast.image : undefined;
  const showTypeIcon = !leftImage && showIcon;
  const showCornerBadge = !!leftImage && showIcon && (o.showTypeBadge ?? true);
  const hasLeft = !!leftImage || showTypeIcon;
  const showAccentBar = o.showAccentBar ?? (!hasLeft && !filled);

  // Sizes
  const radius = o.borderRadius ?? 18;
  const iconSize = o.iconSize ?? 40;
  const imageSize = o.imageSize ?? 44;
  const innerBadge = Math.round(iconSize * 0.55);
  const cornerBadge = Math.max(14, Math.round(iconSize * 0.42));
  const titleLines = o.titleLines ?? 1;
  const messageLines = o.messageLines ?? 3;

  const hiddenY = isTop ? -(topOffset + 200) : bottomOffset + 200;

  const translateY = useRef(new Animated.Value(hiddenY)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(1)).current;
  const exiting = useRef(false);
  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;
  const onHideRef = useRef(toast.onHide);
  onHideRef.current = toast.onHide;

  const dragging = useRef(false);

  // Reduce motion: fade only, no slide. The `reduceMotion` option wins over
  // the system accessibility setting.
  const reduceMotion = useRef(o.reduceMotion ?? false);

  // The progress bar runs on the native driver: it slides inside a clipped
  // track instead of animating `width` on the JS thread.
  const [trackWidth, setTrackWidth] = useState(0);
  const onTrackLayout = (e: LayoutChangeEvent) =>
    setTrackWidth(e.nativeEvent.layout.width);

  const pauseTimer = () => progress.stopAnimation();

  const startTimer = () => {
    if (duration <= 0 || exiting.current || dragging.current) return;
    progress.stopAnimation((value) => {
      Animated.timing(progress, {
        toValue: 0,
        duration: value * duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) dismiss();
      });
    });
  };

  const dismiss = () => {
    if (exiting.current) return;
    exiting.current = true;
    progress.stopAnimation();
    const fadeOut = Animated.timing(opacity, {
      toValue: 0,
      duration: reduceMotion.current ? 160 : 200,
      useNativeDriver: true,
    });
    (reduceMotion.current
      ? fadeOut
      : Animated.parallel([
          Animated.timing(translateY, {
            toValue: hiddenY,
            duration: 240,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
          fadeOut,
        ])
    ).start(() => {
      onHideRef.current?.();
      onExitedRef.current();
    });
  };

  // Latest-closure ref so the (once-created) PanResponder never goes stale.
  const actions = useRef({ dismiss, startTimer, pauseTimer });
  actions.current = { dismiss, startTimer, pauseTimer };

  const snapBack = () => {
    dragging.current = false;
    Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
    actions.current.startTimer();
  };

  // Swipe toward the edge to dismiss: up for top toasts, down for bottom ones.
  // Dragging the other way only gives a little and springs back.
  const isVerticalDrag = (g: PanResponderGestureState) =>
    Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx);

  // useMemo, not useRef(create()), so it is built once instead of every render.
  const pan = useMemo(
    () =>
      PanResponder.create({
        // Capture phase so the inner Pressable can't keep the drag.
        onMoveShouldSetPanResponderCapture: (_, g) => isVerticalDrag(g),
        onMoveShouldSetPanResponder: (_, g) => isVerticalDrag(g),
        onPanResponderGrant: () => {
          dragging.current = true;
          actions.current.pauseTimer();
        },
        onPanResponderMove: (_, g) => {
          const toward = isTop ? Math.min(g.dy, 0) : Math.max(g.dy, 0);
          const away = isTop ? Math.max(g.dy, 0) : Math.min(g.dy, 0);
          translateY.setValue(toward + away * 0.15);
        },
        onPanResponderRelease: (_, g) => {
          const shouldDismiss = isTop
            ? g.dy < -24 || g.vy < -0.6
            : g.dy > 24 || g.vy > 0.6;
          if (shouldDismiss) {
            dragging.current = false;
            actions.current.dismiss();
            return;
          }
          snapBack();
        },
        onPanResponderTerminate: () => snapBack(),
        onPanResponderTerminationRequest: () => false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Enter animation + announce for screen readers.
  useEffect(() => {
    let alive = true;
    const enter = (reduce: boolean) => {
      if (!alive) return;
      reduceMotion.current = reduce;
      if (reduce) {
        translateY.setValue(0);
        Animated.timing(opacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }).start();
      } else {
        Animated.parallel([
          Animated.spring(translateY, {
            toValue: 0,
            damping: 18,
            stiffness: 180,
            mass: 0.9,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }),
        ]).start();
      }
      startTimer();
    };
    if (o.reduceMotion !== undefined) {
      enter(o.reduceMotion);
    } else {
      AccessibilityInfo.isReduceMotionEnabled().then(enter, () => enter(false));
    }
    const spoken = [toast.title, toast.message].filter(Boolean).join('. ');
    if (spoken) AccessibilityInfo.announceForAccessibility(spoken);
    return () => {
      alive = false;
      progress.stopAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Same id shown again → content updated, restart the timer.
  const firstRev = useRef(toast.rev);
  useEffect(() => {
    if (toast.rev === firstRev.current) return;
    progress.stopAnimation();
    progress.setValue(1);
    startTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.rev, duration]);

  useEffect(() => {
    if (toast.dismissing) dismiss();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.dismissing]);

  const handlePress = () => {
    toast.onPress?.();
    dismiss();
  };

  const barTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-trackWidth, 0],
  });

  const sizeStyle = {
    ...(o.width !== undefined && { width: o.width }),
    ...(o.maxWidth !== undefined && { maxWidth: o.maxWidth }),
    ...(o.minHeight !== undefined && { minHeight: o.minHeight }),
    ...(o.height !== undefined && { height: o.height }),
  };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.container,
        isTop ? { top: topOffset } : { bottom: bottomOffset },
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
      {...pan.panHandlers}
    >
      <View
        style={[
          styles.shadow,
          { backgroundColor: cardBg, borderColor, borderRadius: radius },
          glass && styles.glassShadow,
          sizeStyle,
          o.style,
        ]}
      >
        <Pressable
          onPress={handlePress}
          onPressIn={pauseTimer}
          onPressOut={startTimer}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[styles.card, { borderRadius: radius }]}
        >
          {glass ? (
            <GlassLayer
              scheme={scheme}
              intensity={o.glassIntensity ?? 60}
            />
          ) : null}

          {variant === 'tinted' && !glass ? (
            <View
              pointerEvents="none"
              style={[
                styles.fill,
                {
                  backgroundColor: accent,
                  opacity: scheme === 'dark' ? 0.16 : 0.08,
                },
              ]}
            />
          ) : null}

          {showAccentBar ? (
            <View style={[styles.accentBar, { backgroundColor: accent }]} />
          ) : null}

          <View
            style={[
              styles.row,
              showAccentBar && styles.rowWithBar,
              !hasLeft && styles.rowTextOnly,
            ]}
          >
            {leftImage ? (
              <View style={{ width: iconSize, height: iconSize }}>
                <Image
                  source={leftImage}
                  style={{
                    width: iconSize,
                    height: iconSize,
                    borderRadius: Math.round(iconSize * 0.28),
                  }}
                />
                {showCornerBadge ? (
                  <View
                    style={[
                      styles.cornerBadge,
                      {
                        width: cornerBadge,
                        height: cornerBadge,
                        borderRadius: cornerBadge / 2,
                        backgroundColor: badgeBg,
                        borderColor: cardBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.glyph,
                        {
                          color: badgeGlyph,
                          fontSize: Math.round(cornerBadge * 0.5),
                          lineHeight: Math.round(cornerBadge * 0.62),
                        },
                      ]}
                    >
                      {glyph}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : showTypeIcon ? (
              <View
                style={[
                  styles.iconWrap,
                  {
                    width: iconSize,
                    height: iconSize,
                    borderRadius: Math.round(iconSize * 0.3),
                  },
                ]}
              >
                <View
                  style={[
                    styles.fill,
                    {
                      backgroundColor: filled ? '#FFFFFF' : accent,
                      opacity: filled ? 0.22 : 0.12,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.innerBadge,
                    {
                      width: innerBadge,
                      height: innerBadge,
                      borderRadius: innerBadge / 2,
                      backgroundColor: badgeBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.glyph,
                      {
                        color: badgeGlyph,
                        fontSize: Math.round(innerBadge * 0.58),
                        lineHeight: Math.round(innerBadge * 0.72),
                      },
                    ]}
                  >
                    {glyph}
                  </Text>
                </View>
              </View>
            ) : null}

            <View style={styles.texts}>
              {toast.title ? (
                <Text
                  numberOfLines={titleLines}
                  style={[styles.title, { color: titleColor }, o.titleStyle]}
                >
                  {toast.title}
                </Text>
              ) : null}
              {toast.message ? (
                <Text
                  numberOfLines={messageLines}
                  style={[
                    styles.message,
                    { color: messageColor },
                    filled && styles.softText,
                    o.messageStyle,
                  ]}
                >
                  {toast.message}
                </Text>
              ) : null}
            </View>

            {rightImage ? (
              <Image
                source={rightImage}
                style={{
                  width: imageSize,
                  height: imageSize,
                  borderRadius: Math.round(imageSize * 0.23),
                }}
              />
            ) : null}
          </View>

          {showProgress && duration > 0 ? (
            <View
              onLayout={onTrackLayout}
              style={[
                styles.track,
                {
                  backgroundColor: filled
                    ? 'rgba(255,255,255,0.25)'
                    : palette.track,
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.bar,
                  {
                    backgroundColor: filled ? onFilled : accent,
                    width: trackWidth,
                    transform: [{ translateX: barTranslateX }],
                  },
                ]}
              />
            </View>
          ) : null}
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  shadow: {
    width: '100%',
    maxWidth: 560,
    borderWidth: StyleSheet.hairlineWidth,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
      },
      android: { elevation: 8 },
      default: {},
    }),
  },
  // A shadow shows through a translucent card as a darker inner layer, so glass has none (iOS and Android).
  glassShadow: {
    borderWidth: 1,
    ...Platform.select({
      ios: { shadowOpacity: 0 },
      android: { elevation: 0 },
      default: {},
    }),
  },
  card: {
    flexGrow: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 12,
  },
  rowWithBar: {
    paddingLeft: 18,
  },
  rowTextOnly: {
    paddingVertical: 14,
    paddingRight: 16,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  innerBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontWeight: '800',
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  message: {
    fontSize: 13.5,
    lineHeight: 18,
    marginTop: 2,
  },
  softText: {
    opacity: 0.88,
  },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    overflow: 'hidden',
  },
  bar: {
    height: 3,
  },
});

function shallowEqual(a: object, b: object) {
  const ak = Object.keys(a) as (keyof typeof a)[];
  if (ak.length !== Object.keys(b).length) return false;
  return ak.every((k) => a[k] === b[k]);
}

/** Skips re-renders from the provider unless something this toast shows changed. */
export const ToastItem = memo(
  ToastItemImpl,
  (prev, next) =>
    prev.toast === next.toast &&
    prev.scheme === next.scheme &&
    prev.topOffset === next.topOffset &&
    prev.bottomOffset === next.bottomOffset &&
    prev.onExited === next.onExited &&
    shallowEqual(prev.config, next.config)
);
