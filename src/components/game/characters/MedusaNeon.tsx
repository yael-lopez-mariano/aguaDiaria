import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Cheeks, Eyes, Smile, useBlink, useLoop } from './parts';

const TENTACLES = [
  { left: 30, height: 30, delay: 0 },
  { left: 40, height: 38, delay: 180 },
  { left: 50, height: 34, delay: 360 },
  { left: 60, height: 40, delay: 120 },
  { left: 70, height: 28, delay: 300 },
];

function Tentacle({ left, height, delay }: (typeof TENTACLES)[number]) {
  const sway = useLoop(1300, delay);
  const rotate = sway.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '14deg'] });
  return <Animated.View style={[styles.tentacle, { left: left - 2.5, height, transform: [{ rotate }] }]} />;
}

/**
 * Medusa Neón — brilla en las profundidades.
 * Campana rosa-violeta que late, un aura de neón que pulsa y cinco
 * tentáculos que se mecen cada uno a su ritmo.
 */
export default function MedusaNeon() {
  const blink = useBlink();
  const pulse = useLoop(1500);

  const bellScaleY = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] });
  const bellScaleX = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const auraScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.15] });
  const auraOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.15] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.aura, { opacity: auraOpacity, transform: [{ scale: auraScale }] }]} />

      {TENTACLES.map((tentacle) => (
        <Tentacle key={tentacle.left} {...tentacle} />
      ))}

      <Animated.View style={[styles.bell, { transform: [{ scaleX: bellScaleX }, { scaleY: bellScaleY }] }]}>
        <LinearGradient colors={['#F0ABFC', '#C026D3', '#7C3AED']} style={StyleSheet.absoluteFill} />
        <View style={styles.spot1} />
        <View style={styles.spot2} />
        <View style={styles.rim} />
      </Animated.View>

      <Eyes blink={blink} top={34} gap={20} size={12} pupil="#3B0764" />
      <Cheeks top={50} gap={36} color="rgba(255, 255, 255, 0.45)" />
      <Smile top={47} width={12} color="#3B0764" />
    </View>
  );
}

const styles = StyleSheet.create({
  aura: {
    position: 'absolute',
    top: 6,
    left: 10,
    width: 80,
    height: 66,
    borderRadius: 40,
    backgroundColor: '#E879F9',
  },
  bell: {
    position: 'absolute',
    top: 14,
    left: 20,
    width: 60,
    height: 48,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    overflow: 'hidden',
    transformOrigin: 'bottom',
    borderWidth: 2,
    borderColor: '#FAE8FF',
  },
  spot1: { position: 'absolute', top: 8, left: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  spot2: { position: 'absolute', top: 6, right: 14, width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)' },
  rim: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 6, backgroundColor: 'rgba(250, 232, 255, 0.5)' },
  tentacle: {
    position: 'absolute',
    top: 56,
    width: 5,
    borderRadius: 3,
    backgroundColor: '#E879F9',
    transformOrigin: 'top',
    opacity: 0.9,
  },
});
