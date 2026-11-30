import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { DropBody, Eyes, Smile, useBlink, useLoop, useSpin } from './parts';

const STARS = [
  { top: 36, left: 40, size: 2.5, delay: 0 },
  { top: 44, left: 62, size: 3, delay: 400 },
  { top: 74, left: 36, size: 2.5, delay: 800 },
  { top: 78, left: 60, size: 3.5, delay: 200 },
  { top: 64, left: 68, size: 2, delay: 600 },
];

function TwinkleStar({ top, left, size, delay }: (typeof STARS)[number]) {
  const twinkle = useLoop(1100, delay);
  const opacity = twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] });
  return <Animated.View style={{ position: 'absolute', top, left, width: size, height: size, borderRadius: size, backgroundColor: '#FFFFFF', opacity }} />;
}

/**
 * Gota Galáctica — vino del espacio a probar el agua de la Tierra.
 * Gota de nebulosa con estrellas que titilan dentro, un anillo planetario
 * y una pequeña luna que la orbita, todo envuelto en un aura cósmica.
 */
export default function GotaGalactica() {
  const blink = useBlink();
  const orbit = useSpin(3200);
  const aura = useLoop(2000);

  const orbitRotate = orbit.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const auraScale = aura.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.1] });
  const auraOpacity = aura.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.15] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.aura, { opacity: auraOpacity, transform: [{ scale: auraScale }] }]} />

      {/* Mitad trasera del anillo */}
      <View style={[styles.ring, styles.ringBack]} />

      <DropBody color="#4C1D95" shade="#1E1B4B">
        <View style={styles.nebula} />
        <View style={styles.nebula2} />
        {STARS.map((star) => (
          <TwinkleStar key={`${star.top}-${star.left}`} {...star} />
        ))}
        <Eyes blink={blink} top={50} gap={20} size={12} pupil="#1E1B4B" sclera="#E0E7FF" />
        <Smile top={65} width={14} color="#E0E7FF" />
      </DropBody>

      {/* Mitad delantera del anillo */}
      <View style={[styles.ring, styles.ringFront]} />

      {/* Luna en órbita */}
      <Animated.View style={[styles.orbit, { transform: [{ rotate: orbitRotate }] }]}>
        <View style={styles.moon}>
          <View style={styles.crater} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  aura: { position: 'absolute', top: 8, left: 8, width: 84, height: 84, borderRadius: 42, backgroundColor: '#8B5CF6' },
  nebula: { position: 'absolute', top: 56, left: 30, width: 30, height: 22, borderRadius: 15, backgroundColor: 'rgba(236, 72, 153, 0.45)' },
  nebula2: { position: 'absolute', top: 40, left: 50, width: 20, height: 18, borderRadius: 10, backgroundColor: 'rgba(56, 189, 248, 0.35)' },
  ring: {
    position: 'absolute',
    top: 54,
    left: 8,
    width: 84,
    height: 22,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: '#FBBF24',
    transform: [{ rotate: '-12deg' }],
  },
  ringBack: { opacity: 0.5 },
  ringFront: { borderTopColor: 'transparent', borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  orbit: { position: 'absolute', top: 6, left: 6, width: 88, height: 88 },
  moon: {
    position: 'absolute',
    top: -2,
    left: 38,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  crater: { position: 'absolute', top: 3, left: 2, width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: '#94A3B8' },
});
