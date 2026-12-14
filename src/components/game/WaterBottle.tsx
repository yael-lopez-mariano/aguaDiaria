import { LinearGradient } from 'expo-linear-gradient';
import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { BOTTLE_COLORS } from '../../constants/bottleGame';

interface WaterBottleProps {
  color: number;
  shiny: boolean;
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

/**
 * Una botellita de agua del tablero de "Botellas brillantes".
 *
 * Se dibuja solo con Views (tapa, cuello, cuerpo con agua y reflejo).
 * Cada botella anima su propio movimiento: al cambiar de fila o columna se
 * desliza a su nueva casilla, al aparecer cae desde arriba y al combinarse
 * se encoge y desaparece. La versión brillante late y suelta destellos.
 */
function WaterBottle({ color, shiny, size, row, col, spawnOffset, clearing, selected, hinted }: WaterBottleProps) {
  const palette = BOTTLE_COLORS[color] ?? BOTTLE_COLORS[0];
  const position = useRef(new Animated.ValueXY({ x: col * size, y: (row - spawnOffset) * size })).current;
  const scale = useRef(new Animated.Value(spawnOffset > 0 ? 1 : 0.2)).current;
  const pulse = useRef(new Animated.Value(0)).current;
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

  // Latido de las brillantes.
  useEffect(() => {
    if (!shiny) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shiny, pulse]);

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
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] });
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.08] });
  const sparkleOpacity = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.2, 1, 0.2] });

  const s = size;
  const bodyWidth = s * 0.56;
  const bodyHeight = s * 0.6;
  const border = Math.max(1.5, s * 0.04);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.cell,
        { width: s, height: s, transform: [...position.getTranslateTransform(), { scale }, { rotate }] },
      ]}
    >
      {selected && <View style={[styles.selection, { borderRadius: s * 0.24, borderWidth: Math.max(2, s * 0.05) }]} />}

      {shiny && (
        <Animated.View
          style={[
            styles.glow,
            {
              width: s * 0.92,
              height: s * 0.92,
              borderRadius: s * 0.46,
              backgroundColor: palette.glow,
              opacity: glowOpacity,
              transform: [{ scale: glowScale }],
            },
          ]}
        />
      )}

      {/* Tapa */}
      <View
        style={{
          position: 'absolute',
          top: s * 0.08,
          width: s * 0.28,
          height: s * 0.1,
          borderRadius: s * 0.03,
          backgroundColor: shiny ? '#FFFFFF' : palette.dark,
          borderWidth: shiny ? border * 0.7 : 0,
          borderColor: palette.dark,
        }}
      />
      {/* Cuello */}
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
      {/* Cuerpo */}
      <View
        style={{
          position: 'absolute',
          top: s * 0.25,
          width: bodyWidth,
          height: bodyHeight,
          borderRadius: s * 0.15,
          borderWidth: border,
          borderColor: shiny ? '#FFFFFF' : palette.dark,
          backgroundColor: 'rgba(255,255,255,0.8)',
          overflow: 'hidden',
        }}
      >
        <LinearGradient
          colors={shiny ? ['#FFFFFF', palette.glow, palette.water] : [palette.glow, palette.water, palette.water]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.water, { height: '74%' }]}
        />
        {/* Superficie del agua */}
        <View style={[styles.surface, { bottom: '70%', height: Math.max(2, s * 0.05), backgroundColor: palette.glow }]} />
        {/* Reflejo */}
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
        {shiny && <Text style={[styles.star, { fontSize: s * 0.22, top: bodyHeight * 0.34 }]}>★</Text>}
      </View>

      {shiny && (
        <>
          <Animated.Text style={[styles.sparkle, { fontSize: s * 0.2, top: s * 0.02, right: s * 0.06, opacity: sparkleOpacity }]}>
            ✦
          </Animated.Text>
          <Animated.Text style={[styles.sparkle, { fontSize: s * 0.15, bottom: s * 0.1, left: s * 0.06, opacity: sparkleOpacity }]}>
            ✦
          </Animated.Text>
        </>
      )}
    </Animated.View>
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
  water: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  surface: { position: 'absolute', left: 0, right: 0, opacity: 0.9 },
  star: { position: 'absolute', alignSelf: 'center', color: '#FFFFFF', fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.25)', textShadowRadius: 2 },
  sparkle: { position: 'absolute', color: '#FFFFFF', fontWeight: '900', textShadowColor: 'rgba(250,204,21,0.9)', textShadowRadius: 4 },
});
