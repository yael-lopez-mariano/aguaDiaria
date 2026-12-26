import { LinearGradient } from 'expo-linear-gradient';
import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { BOTTLE_COLORS, BottleColor, SpecialKind } from '../../constants/bottleGame';

interface WaterBottleProps {
  color: number;
  /** Dulce especial (paleta, bombón o gomita arcoíris); null = botella normal. */
  special: SpecialKind | null;
  /** Lado de la casilla en puntos. */
  size: number;
  row: number;
  col: number;
  /** Filas por encima del tablero desde donde cae al aparecer (0 = aparece con un "pop"). */
  spawnOffset: number;
  clearing: boolean;
  selected: boolean;
  hinted: boolean;
}

const RAINBOW = ['#F43F5E', '#FB923C', '#FACC15', '#22C55E', '#2F9BFF', '#A855F7'] as const;

/**
 * Una pieza del tablero de "Botellas brillantes": una botellita de agua o,
 * si se formó con una combinación grande, un dulce especial.
 *
 * Todo se dibuja solo con Views. Cada pieza anima su propio movimiento: al
 * cambiar de fila o columna se desliza a su nueva casilla, al aparecer cae
 * desde arriba y al combinarse se encoge y desaparece. Los dulces laten y
 * la gomita arcoíris además gira.
 */
function WaterBottle({ color, special, size, row, col, spawnOffset, clearing, selected, hinted }: WaterBottleProps) {
  const palette = BOTTLE_COLORS[color] ?? BOTTLE_COLORS[0];
  const position = useRef(new Animated.ValueXY({ x: col * size, y: (row - spawnOffset) * size })).current;
  const scale = useRef(new Animated.Value(spawnOffset > 0 ? 1 : 0.2)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const wiggle = useRef(new Animated.Value(0)).current;

  // Deslizarse a la casilla (intercambios y caídas).
  useEffect(() => {
    Animated.timing(position, {
      toValue: { x: col * size, y: row * size },
      duration: spawnOffset > 0 ? 220 + spawnOffset * 35 : 170,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
    // spawnOffset solo importa al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row, col, size, position]);

  // Aparecer con "pop", resaltar al seleccionar y desaparecer al combinar.
  useEffect(() => {
    Animated.spring(scale, {
      toValue: clearing ? 0 : selected ? 1.14 : 1,
      speed: clearing ? 30 : 18,
      bounciness: clearing ? 0 : 10,
      useNativeDriver: true,
    }).start();
  }, [clearing, selected, scale]);

  // Latido de los dulces y giro de la gomita arcoíris.
  useEffect(() => {
    if (!special) return;
    const loops = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
    ];
    if (special === 'rainbow') {
      loops.push(Animated.loop(Animated.timing(spin, { toValue: 1, duration: 3600, easing: Easing.linear, useNativeDriver: true })));
    }
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [special, pulse, spin]);

  // Balanceo de pista.
  useEffect(() => {
    if (!hinted) {
      wiggle.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(wiggle, { toValue: 1, duration: 140, useNativeDriver: true }),
        Animated.timing(wiggle, { toValue: -1, duration: 280, useNativeDriver: true }),
        Animated.timing(wiggle, { toValue: 0, duration: 140, useNativeDriver: true }),
        Animated.delay(500),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [hinted, wiggle]);

  const rotate = wiggle.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.8] });
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.08] });
  const candyScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.04] });
  const spinRotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const s = size;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.cell,
        { width: s, height: s, transform: [...position.getTranslateTransform(), { scale }, { rotate }] },
      ]}
    >
      {selected && <View style={[styles.selection, { borderRadius: s * 0.24, borderWidth: Math.max(2, s * 0.05) }]} />}

      {special && (
        <Animated.View
          style={[
            styles.glow,
            {
              width: s * 0.92,
              height: s * 0.92,
              borderRadius: s * 0.46,
              backgroundColor: special === 'rainbow' ? '#FFFFFF' : palette.glow,
              opacity: glowOpacity,
              transform: [{ scale: glowScale }],
            },
          ]}
        />
      )}

      {special ? (
        <Animated.View
          style={[
            styles.candyBox,
            { width: s, height: s, transform: [{ scale: candyScale }, ...(special === 'rainbow' ? [{ rotate: spinRotate }] : [])] },
          ]}
        >
          {special === 'rainbow' ? (
            <RainbowGummy s={s} />
          ) : special === 'bonbon' ? (
            <Bonbon s={s} palette={palette} />
          ) : (
            <Lollipop s={s} palette={palette} vertical={special === 'lollipopCol'} />
          )}
        </Animated.View>
      ) : (
        <PlainBottle s={s} palette={palette} />
      )}
    </Animated.View>
  );
}

/** Botellita de agua normal: tapa, cuello, cuerpo con agua y reflejo. */
function PlainBottle({ s, palette }: { s: number; palette: BottleColor }) {
  const bodyWidth = s * 0.56;
  const bodyHeight = s * 0.6;
  const border = Math.max(1.5, s * 0.04);
  return (
    <>
      <View
        style={{
          position: 'absolute',
          top: s * 0.08,
          width: s * 0.28,
          height: s * 0.1,
          borderRadius: s * 0.03,
          backgroundColor: palette.dark,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: s * 0.17,
          width: s * 0.22,
          height: s * 0.1,
          backgroundColor: 'rgba(255,255,255,0.85)',
          borderLeftWidth: border,
          borderRightWidth: border,
          borderColor: palette.dark,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: s * 0.25,
          width: bodyWidth,
          height: bodyHeight,
          borderRadius: s * 0.15,
          borderWidth: border,
          borderColor: palette.dark,
          backgroundColor: 'rgba(255,255,255,0.8)',
          overflow: 'hidden',
        }}
      >
        <LinearGradient
          colors={[palette.glow, palette.water, palette.water]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.water, { height: '74%' }]}
        />
        <View style={[styles.surface, { bottom: '70%', height: Math.max(2, s * 0.05), backgroundColor: palette.glow }]} />
        <View
          style={{
            position: 'absolute',
            left: bodyWidth * 0.14,
            top: bodyHeight * 0.1,
            width: bodyWidth * 0.16,
            height: bodyHeight * 0.55,
            borderRadius: s * 0.05,
            backgroundColor: 'rgba(255,255,255,0.65)',
          }}
        />
      </View>
    </>
  );
}

/** Paleta: dulce redondo con aros y palito; la flecha indica si limpia fila (↔) o columna (↕). */
function Lollipop({ s, palette, vertical }: { s: number; palette: BottleColor; vertical: boolean }) {
  const head = s * 0.62;
  const border = Math.max(1.5, s * 0.04);
  return (
    <>
      <View
        style={{
          position: 'absolute',
          top: s * 0.6,
          width: s * 0.09,
          height: s * 0.34,
          borderRadius: s * 0.04,
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: 'rgba(0,0,0,0.15)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: s * 0.04,
          width: head,
          height: head,
          borderRadius: head / 2,
          backgroundColor: palette.water,
          borderWidth: border,
          borderColor: palette.dark,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: head * 0.7,
            height: head * 0.7,
            borderRadius: head * 0.35,
            borderWidth: Math.max(2, s * 0.06),
            borderColor: 'rgba(255,255,255,0.85)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: head * 0.3,
              height: head * 0.3,
              borderRadius: head * 0.15,
              backgroundColor: palette.glow,
            }}
          />
        </View>
        <Text style={[styles.arrow, { fontSize: s * 0.3 }]}>{vertical ? '↕' : '↔'}</Text>
      </View>
    </>
  );
}

/** Bombón: dulce envuelto con dos "moños" de papel a los lados. */
function Bonbon({ s, palette }: { s: number; palette: BottleColor }) {
  const body = s * 0.52;
  const twist = s * 0.22;
  const border = Math.max(1.5, s * 0.04);
  const twistStyle = {
    position: 'absolute' as const,
    top: s * 0.5 - twist / 2,
    width: twist,
    height: twist,
    borderRadius: s * 0.04,
    backgroundColor: palette.glow,
    borderWidth: border,
    borderColor: palette.dark,
    transform: [{ rotate: '45deg' }],
  };
  return (
    <>
      <View style={[twistStyle, { left: s * 0.06 }]} />
      <View style={[twistStyle, { right: s * 0.06 }]} />
      <View
        style={{
          position: 'absolute',
          top: s * 0.5 - body / 2,
          width: body,
          height: body,
          borderRadius: body / 2,
          borderWidth: border,
          borderColor: palette.dark,
          overflow: 'hidden',
        }}
      >
        <LinearGradient colors={[palette.glow, palette.water, palette.dark]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* Franjas del envoltorio */}
        <View style={[styles.wrapStripe, { left: body * 0.3, width: body * 0.1 }]} />
        <View style={[styles.wrapStripe, { left: body * 0.6, width: body * 0.1 }]} />
        <View
          style={{
            position: 'absolute',
            top: body * 0.14,
            left: body * 0.16,
            width: body * 0.22,
            height: body * 0.16,
            borderRadius: body * 0.1,
            backgroundColor: 'rgba(255,255,255,0.8)',
          }}
        />
      </View>
    </>
  );
}

/** Gomita arcoíris: dulce redondo de todos los colores con chispitas. */
function RainbowGummy({ s }: { s: number }) {
  const d = s * 0.7;
  const sprinkles = [
    { top: 0.2, left: 0.3, color: '#FFFFFF' },
    { top: 0.32, left: 0.66, color: '#FFFFFF' },
    { top: 0.6, left: 0.22, color: '#FFFFFF' },
    { top: 0.66, left: 0.58, color: '#FFFFFF' },
    { top: 0.45, left: 0.45, color: '#FFFFFF' },
  ];
  return (
    <View
      style={{
        position: 'absolute',
        top: s * 0.15,
        width: d,
        height: d,
        borderRadius: d / 2,
        borderWidth: Math.max(2, s * 0.05),
        borderColor: '#FFFFFF',
        overflow: 'hidden',
      }}
    >
      <LinearGradient colors={RAINBOW} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {sprinkles.map((dot, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',
            top: d * dot.top,
            left: d * dot.left,
            width: d * 0.12,
            height: d * 0.06,
            borderRadius: d * 0.03,
            backgroundColor: dot.color,
            transform: [{ rotate: `${index * 50}deg` }],
          }}
        />
      ))}
    </View>
  );
}

export default memo(WaterBottle);

const styles = StyleSheet.create({
  cell: { position: 'absolute', left: 0, top: 0, alignItems: 'center' },
  selection: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  glow: { position: 'absolute', top: '4%' },
  candyBox: { position: 'absolute', top: 0, left: 0, alignItems: 'center' },
  water: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  surface: { position: 'absolute', left: 0, right: 0, opacity: 0.9 },
  arrow: {
    position: 'absolute',
    color: '#FFFFFF',
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowRadius: 3,
  },
  wrapStripe: { position: 'absolute', top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.35)' },
});
