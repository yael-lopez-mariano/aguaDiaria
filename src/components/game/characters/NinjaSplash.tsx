import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { DropBody, Eyes, useBlink, useLoop, useSpin } from './parts';

/**
 * Ninja Splash — rápido y silencioso como una gota en la noche.
 * Gota índigo con cinta negra, listones rojos que ondean y un shuriken
 * de agua que gira a su alrededor.
 */
export default function NinjaSplash() {
  const blink = useBlink();
  const wind = useLoop(700);
  const orbit = useSpin(2200);

  const ribbonA = wind.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '-5deg'] });
  const ribbonB = wind.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '-38deg'] });
  const orbitRotate = orbit.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const starRotate = orbit.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-1080deg'] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Listones de la cinta, detrás del cuerpo */}
      <Animated.View style={[styles.ribbon, { top: 50, transform: [{ rotate: ribbonA }] }]} />
      <Animated.View style={[styles.ribbon, { top: 55, width: 26, transform: [{ rotate: ribbonB }] }]} />

      <DropBody color="#4338CA" shade="#1E1B4B">
        {/* Capucha: deja ver solo la franja de los ojos */}
        <View style={styles.hoodBand} />
        <View style={styles.headband} />
        <View style={styles.knot} />
        <Eyes blink={blink} top={53} gap={18} size={12} determined />
      </DropBody>

      {/* Shuriken en órbita */}
      <Animated.View style={[styles.orbit, { transform: [{ rotate: orbitRotate }] }]}>
        <Animated.View style={[styles.shuriken, { transform: [{ rotate: starRotate }] }]}>
          <View style={styles.blade} />
          <View style={[styles.blade, { transform: [{ rotate: '45deg' }] }]} />
          <View style={styles.hub} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ribbon: {
    position: 'absolute',
    left: 70,
    width: 30,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    transformOrigin: 'left',
  },
  hoodBand: {
    position: 'absolute',
    top: 48,
    left: 25,
    width: 50,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FDE7D4',
  },
  headband: {
    position: 'absolute',
    top: 40,
    left: 22,
    width: 56,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#111827',
  },
  knot: {
    position: 'absolute',
    top: 40,
    left: 70,
    width: 9,
    height: 9,
    borderRadius: 3,
    backgroundColor: '#DC2626',
  },
  orbit: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 76,
    height: 76,
  },
  shuriken: {
    position: 'absolute',
    top: -6,
    left: 32,
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blade: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 2,
    backgroundColor: '#7DD3FC',
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  hub: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#0C4A6E',
  },
});
