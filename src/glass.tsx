import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';

type BlurComponent = ComponentType<Record<string, unknown>>;
interface Blur {
  kind: 'expo' | 'community';
  View: BlurComponent;
}

let cached: Blur | null | undefined;

/**
 * Looks for a blur library the app already has. Nothing is required: without one, the glass effect is a frosted
 * translucent card (no blur of the content behind it).
 */
function findBlur(): Blur | null {
  if (cached !== undefined) return cached;
  cached = null;
  try {
    const mod = require('expo-blur') as { BlurView?: BlurComponent };
    if (mod?.BlurView) cached = { kind: 'expo', View: mod.BlurView };
  } catch {
    /* not installed */
  }
  if (!cached) {
    try {
      const mod = require('@react-native-community/blur') as { BlurView?: BlurComponent };
      if (mod?.BlurView) cached = { kind: 'community', View: mod.BlurView };
    } catch {
      /* not installed */
    }
  }
  return cached;
}

export function hasRealBlur(): boolean {
  return findBlur() !== null;
}

/** `#RRGGBB` + alpha 0..1 → `rgba(...)`. Other color formats are returned unchanged. */
export function withAlpha(color: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const n = parseInt(m[1]!, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

interface GlassProps {
  scheme: 'light' | 'dark';
  /** 0–100. Default 60. */
  intensity: number;
}

/**
 * The blur behind the toast content, one flat layer. The tint, hairline border and shadow belong to the toast card itself,
 * so the card is a single pane of glass. Renders nothing when no blur library is installed.
 */
export function GlassLayer({ scheme, intensity }: GlassProps) {
  const blur = findBlur();
  if (!blur) return null;
  const dark = scheme === 'dark';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {blur.kind === 'expo' ? (
        <blur.View
          style={StyleSheet.absoluteFill}
          intensity={intensity}
          tint={dark ? 'dark' : 'light'}
          // Android: expo-blur only blurs there when this is set (SDK 51+). Other platforms ignore it.
          experimentalBlurMethod="dimezisBlurView"
        />
      ) : (
        <blur.View
          style={StyleSheet.absoluteFill}
          blurType={dark ? 'dark' : 'light'}
          blurAmount={Math.max(1, Math.round(intensity / 4))}
          reducedTransparencyFallbackColor={dark ? '#1F2023' : '#FFFFFF'}
        />
      )}
    </View>
  );
}
