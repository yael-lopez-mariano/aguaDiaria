import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useBlink, useLoop } from './parts';

/**
 * Robo-H2O — un robot purificador de agua.
 * Cabeza de cristal con agua que se mece, ojos de pantalla, antena con
 * luz parpadeante y pequeños propulsores que lo mantienen flotando.
 */
export default function RoboH2O() {
  const blink = useBlink();
  const slosh = useLoop(1600);
  const light = useLoop(900);
  const hover = useLoop(1200, 200);

  const waterRotate = slosh.interpolate({ inputRange: [0, 1], outputRange: ['-9deg', '9deg'] });
  const lightOpacity = light.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] });
  const flame = hover.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.25] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Antena */}
      <View style={styles.antennaStick} />
      <Animated.View style={[styles.antennaLight, { opacity: lightOpacity }]} />

      {/* Cabeza de cristal con agua */}
      <View style={styles.dome}>
        <Animated.View style={[styles.water, { transform: [{ rotate: waterRotate }] }]}>
          <LinearGradient colors={['#7DD3FC', '#0284C7']} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <View style={styles.bubble1} />
        <View style={styles.bubble2} />
        <View style={styles.domeShine} />
      </View>

      {/* Cuerpo metálico */}
      <LinearGradient colors={['#E2E8F0', '#94A3B8', '#CBD5E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.body}>
        <View style={styles.screen}>
          <Animated.View style={[styles.screenEye, { left: 7, transform: [{ scaleY: blink }] }]} />
          <Animated.View style={[styles.screenEye, { right: 7, transform: [{ scaleY: blink }] }]} />
          <View style={styles.screenMouth} />
        </View>
        <View style={styles.bolt} />
      </LinearGradient>

      {/* Brazos */}
      <View style={[styles.arm, { left: 15 }]} />
      <View style={[styles.arm, { right: 15 }]} />

      {/* Propulsores */}
      <Animated.View style={[styles.flame, { left: 36, transform: [{ scaleY: flame }] }]} />
      <Animated.View style={[styles.flame, { right: 36, transform: [{ scaleY: flame }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  antennaStick: { position: 'absolute', top: 4, left: 49, width: 2.5, height: 12, backgroundColor: '#64748B' },
  antennaLight: {
    position: 'absolute',
    top: 0,
    left: 45,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F43F5E',
    shadowColor: '#F43F5E',
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  dome: {
    position: 'absolute',
    top: 14,
    left: 28,
    width: 44,
    height: 30,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: 'rgba(224, 242, 254, 0.55)',
    borderWidth: 2,
    borderColor: '#BAE6FD',
    overflow: 'hidden',
  },
  water: { position: 'absolute', left: -10, right: -10, top: 13, height: 30 },
  bubble1: { position: 'absolute', left: 12, top: 18, width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.8)' },
  bubble2: { position: 'absolute', left: 26, top: 21, width: 3, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.8)' },
  domeShine: { position: 'absolute', left: 7, top: 4, width: 7, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.75)' },
  body: {
    position: 'absolute',
    top: 43,
    left: 24,
    width: 52,
    height: 40,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#64748B',
    alignItems: 'center',
    overflow: 'hidden',
  },
  screen: {
    marginTop: 5,
    width: 40,
    height: 20,
    borderRadius: 7,
    backgroundColor: '#0F172A',
  },
  screenEye: { position: 'absolute', top: 4, width: 9, height: 7, borderRadius: 2, backgroundColor: '#22D3EE' },
  screenMouth: { position: 'absolute', bottom: 3, left: 14, width: 12, height: 2.5, borderRadius: 2, backgroundColor: '#22D3EE' },
  bolt: { marginTop: 4, width: 10, height: 6, borderRadius: 3, backgroundColor: '#FACC15' },
  arm: { position: 'absolute', top: 52, width: 12, height: 20, borderRadius: 6, backgroundColor: '#94A3B8', borderWidth: 2, borderColor: '#64748B' },
  flame: {
    position: 'absolute',
    top: 84,
    width: 9,
    height: 13,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: '#38BDF8',
    transformOrigin: 'top',
    opacity: 0.9,
  },
});
