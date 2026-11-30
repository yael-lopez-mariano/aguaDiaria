import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { DropBody, Eyes, Smile, useBlink, useLoop } from './parts';

/**
 * Capitán Gota — el superhéroe de la hidratación.
 * Gota azul con antifaz, capa roja que ondea al viento y un emblema dorado.
 */
export default function CapitanGota() {
  const blink = useBlink();
  const wind = useLoop(1400);
  const glow = useLoop(1800, 300);

  const capeRotate = wind.interpolate({ inputRange: [0, 1], outputRange: ['-7deg', '9deg'] });
  const capeStretch = wind.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const emblemScale = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Capa: detrás del cuerpo, gira desde los hombros */}
      <Animated.View style={[styles.cape, { transform: [{ rotate: capeRotate }, { scaleY: capeStretch }] }]}>
        <View style={styles.capeInner} />
      </Animated.View>

      <DropBody color="#3BA3FF" shade="#1565C0">
        {/* Antifaz */}
        <View style={styles.mask} />
        <Eyes blink={blink} top={48} gap={20} size={12} />
        <Smile top={64} width={16} />
        {/* Emblema */}
        <Animated.View style={[styles.emblem, { transform: [{ scale: emblemScale }] }]}>
          <Text style={styles.emblemText}>★</Text>
        </Animated.View>
      </DropBody>
    </View>
  );
}

const styles = StyleSheet.create({
  cape: {
    position: 'absolute',
    top: 56,
    left: 22,
    width: 56,
    height: 40,
    transformOrigin: 'top',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 26,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: '#DC2626',
    overflow: 'hidden',
  },
  capeInner: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: 0,
    bottom: 6,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 22,
    backgroundColor: '#F87171',
    opacity: 0.45,
  },
  mask: {
    position: 'absolute',
    top: 45,
    left: 27,
    width: 46,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#0B1F4D',
  },
  emblem: {
    position: 'absolute',
    top: 72,
    left: 42,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FACC15',
    borderWidth: 1.5,
    borderColor: '#FEF9C3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemText: {
    fontSize: 10,
    lineHeight: 12,
    color: '#B45309',
    fontWeight: '900',
  },
});
