import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, ViewStyle } from 'react-native';

/**
 * Piezas y animaciones compartidas por los personajes: un valor que va de
 * 0 a 1 en bucle, el parpadeo de los ojos, el cuerpo de gota y los ojos.
 */

/** Valor animado que oscila 0 → 1 → 0 sin parar (para movimientos de reposo). */
export function useLoop(durationMs: number, delayMs = 0): Animated.Value {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delayMs),
        Animated.timing(value, { toValue: 1, duration: durationMs / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(value, { toValue: 0, duration: durationMs / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [value, durationMs, delayMs]);
  return value;
}

/** Valor animado que avanza 0 → 1 y vuelve a empezar (para giros y órbitas). */
export function useSpin(durationMs: number): Animated.Value {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(value, { toValue: 1, duration: durationMs, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [value, durationMs]);
  return value;
}

/** Escala vertical de los ojos: casi siempre abiertos, con un parpadeo rápido. */
export function useBlink(): Animated.Value {
  const value = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2600 + Math.random() * 1200),
        Animated.timing(value, { toValue: 0.1, duration: 70, useNativeDriver: true }),
        Animated.timing(value, { toValue: 1, duration: 90, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [value]);
  return value;
}

interface DropBodyProps {
  color: string;
  shade: string;
  size?: number;
  top?: number;
  style?: ViewStyle;
  children?: React.ReactNode;
}

/**
 * Cuerpo de gota: un cuadrado con tres esquinas redondas girado 45°, para
 * que la punta quede hacia arriba. `children` se dibuja encima sin girar.
 */
export function DropBody({ color, shade, size = 62, top = 26, style, children }: DropBodyProps) {
  const left = (100 - size) / 2;
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <View
        style={{
          position: 'absolute',
          left,
          top,
          width: size,
          height: size,
          backgroundColor: color,
          borderRadius: size / 2,
          borderTopRightRadius: size * 0.06,
          transform: [{ rotate: '-45deg' }],
          borderWidth: 2.5,
          borderColor: shade,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            right: -size * 0.15,
            bottom: -size * 0.1,
            width: size * 0.7,
            height: size * 0.7,
            borderRadius: size,
            backgroundColor: shade,
            opacity: 0.35,
          }}
        />
      </View>
      {/* brillo */}
      <View
        style={{
          position: 'absolute',
          left: left + size * 0.2,
          top: top + size * 0.28,
          width: size * 0.14,
          height: size * 0.24,
          borderRadius: size,
          backgroundColor: 'rgba(255,255,255,0.75)',
          transform: [{ rotate: '20deg' }],
        }}
      />
      {children}
    </View>
  );
}

interface EyesProps {
  blink: Animated.Value;
  top: number;
  gap?: number;
  size?: number;
  pupil?: string;
  sclera?: string;
  /** Ojos entrecerrados (mirada decidida). */
  determined?: boolean;
}

export function Eyes({ blink, top, gap = 18, size = 13, pupil = '#0B1F33', sclera = '#FFFFFF', determined }: EyesProps) {
  const eye = (side: -1 | 1) => (
    <Animated.View
      key={side}
      style={{
        position: 'absolute',
        top,
        left: 50 + side * (gap / 2) - size / 2,
        width: size,
        height: determined ? size * 0.75 : size * 1.15,
        borderRadius: size,
        backgroundColor: sclera,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scaleY: blink }, ...(determined ? [{ rotate: `${side * -12}deg` }] : [])],
      }}
    >
      <View style={{ width: size * 0.55, height: size * 0.6, borderRadius: size, backgroundColor: pupil }}>
        <View style={{ position: 'absolute', top: 1, left: 1, width: size * 0.2, height: size * 0.2, borderRadius: size, backgroundColor: '#FFFFFF' }} />
      </View>
    </Animated.View>
  );
  return (
    <>
      {eye(-1)}
      {eye(1)}
    </>
  );
}

/** Sonrisa simple: un medio círculo con solo el borde inferior. */
export function Smile({ top, width = 16, color = '#0B1F33' }: { top: number; width?: number; color?: string }) {
  return (
    <View
      style={{
        position: 'absolute',
        top,
        left: 50 - width / 2,
        width,
        height: width / 2,
        borderBottomLeftRadius: width,
        borderBottomRightRadius: width,
        borderWidth: 2.5,
        borderTopWidth: 0,
        borderColor: color,
      }}
    />
  );
}

/** Mejillas rosadas. */
export function Cheeks({ top, gap = 30, color = 'rgba(255, 120, 160, 0.45)' }: { top: number; gap?: number; color?: string }) {
  return (
    <>
      {[-1, 1].map((side) => (
        <View
          key={side}
          style={{ position: 'absolute', top, left: 50 + (side * gap) / 2 - 4, width: 8, height: 5, borderRadius: 4, backgroundColor: color }}
        />
      ))}
    </>
  );
}
