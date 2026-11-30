import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { Eyes, Smile, useBlink, useLoop } from './parts';

const SPARKLES = [
  { top: 6, left: 14, delay: 0 },
  { top: 18, left: 84, delay: 500 },
  { top: 62, left: 6, delay: 900 },
  { top: 70, left: 88, delay: 1300 },
];

function Sparkle({ top, left, delay }: (typeof SPARKLES)[number]) {
  const twinkle = useLoop(1400, delay);
  const scale = twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] });
  return <Animated.Text style={[styles.sparkle, { top, left, opacity: twinkle, transform: [{ scale }] }]}>✦</Animated.Text>;
}

/**
 * Rey Tsunami — el soberano de todas las olas.
 * Una gran ola con cresta de espuma, corona dorada con gemas, capa
 * morada real y destellos que titilan a su alrededor.
 */
export default function ReyTsunami() {
  const blink = useBlink();
  const roll = useLoop(1800);
  const regal = useLoop(2400, 400);

  const crestRotate = roll.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '8deg'] });
  const crownY = regal.interpolate({ inputRange: [0, 1], outputRange: [0, -3] });
  const foamX = roll.interpolate({ inputRange: [0, 1], outputRange: [-3, 3] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {SPARKLES.map((sparkle) => (
        <Sparkle key={`${sparkle.top}-${sparkle.left}`} {...sparkle} />
      ))}

      {/* Capa real con ribete dorado */}
      <View style={styles.cape}>
        <View style={styles.capeTrim} />
      </View>

      {/* Cuerpo de ola */}
      <View style={styles.body}>
        <LinearGradient colors={['#5EEAD4', '#0D9488', '#115E59']} style={StyleSheet.absoluteFill} />
        <Animated.View style={[styles.foamLine, { transform: [{ translateX: foamX }] }]} />
      </View>

      {/* Cresta enrollada */}
      <Animated.View style={[styles.crest, { transform: [{ rotate: crestRotate }] }]}>
        <View style={styles.crestCurl} />
        <View style={[styles.foamDot, { top: 1, left: 10 }]} />
        <View style={[styles.foamDot, { top: 6, left: 3, width: 6, height: 6 }]} />
        <View style={[styles.foamDot, { top: 0, left: 22, width: 5, height: 5 }]} />
      </Animated.View>

      <Eyes blink={blink} top={52} gap={20} size={12} />
      <Smile top={68} width={18} color="#042F2E" />

      {/* Corona */}
      <Animated.View style={[styles.crown, { transform: [{ translateY: crownY }] }]}>
        <View style={styles.crownBase} />
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.crownPeak, { left: i * 10 }]} />
        ))}
        <View style={[styles.gem, { left: 12, backgroundColor: '#EF4444' }]} />
        <Text style={styles.crownStar}>✦</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sparkle: { position: 'absolute', color: '#FDE047', fontSize: 12, fontWeight: '900' },
  cape: {
    position: 'absolute',
    top: 48,
    left: 12,
    width: 76,
    height: 46,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#6B21A8',
  },
  capeTrim: {
    position: 'absolute',
    bottom: 0,
    left: 10,
    right: 10,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FACC15',
  },
  body: {
    position: 'absolute',
    top: 36,
    left: 22,
    width: 56,
    height: 54,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#CCFBF1',
  },
  foamLine: { position: 'absolute', bottom: 8, left: 6, right: 6, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)' },
  crest: {
    position: 'absolute',
    top: 14,
    left: 46,
    width: 46,
    height: 40,
    transformOrigin: 'bottom left',
  },
  crestCurl: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 11,
    borderColor: '#14B8A6',
    borderLeftColor: 'transparent',
    borderBottomColor: 'transparent',
    transform: [{ rotate: '-20deg' }],
  },
  foamDot: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' },
  crown: { position: 'absolute', top: 20, left: 30, width: 30, height: 20 },
  crownBase: { position: 'absolute', bottom: 0, left: 0, width: 30, height: 9, borderRadius: 2, backgroundColor: '#FACC15', borderWidth: 1.5, borderColor: '#A16207' },
  crownPeak: {
    position: 'absolute',
    bottom: 7,
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 11,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#FACC15',
  },
  gem: { position: 'absolute', bottom: 2, width: 6, height: 5, borderRadius: 2 },
  crownStar: { position: 'absolute', top: -9, left: 11, fontSize: 9, color: '#FEF9C3' },
});
