import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { VillageAvatarId } from '../../storage/villageGameStorage';

export interface AvatarDefinition {
  id: VillageAvatarId;
  name: string;
  unlockText: string;
  icon: string;
  color: string;
  detail: string;
}

export const VILLAGE_AVATARS: AvatarDefinition[] = [
  { id: 'gotita', name: 'Gotita', unlockText: 'Avatar inicial', icon: '💧', color: '#7FC8FF', detail: 'Una gota pequeña y alegre' },
  { id: 'burbuja', name: 'Burbuja', unlockText: 'Nivel 2', icon: '◯', color: '#BAE6FD', detail: 'Una esfera transparente que flota' },
  { id: 'ola', name: 'Ola', unlockText: 'Nivel 3', icon: '〰', color: '#14B8A6', detail: 'Una pequeña ola turquesa' },
  { id: 'hielo', name: 'Hielo', unlockText: 'Nivel 4', icon: '🧊', color: '#BAE6FD', detail: 'Un cubito celeste con destellos' },
  { id: 'nube', name: 'Nube', unlockText: 'Nivel 5', icon: '☁️', color: '#FFFFFF', detail: 'Una nube blanca con lluvia' },
];

export function getAvatarDefinition(id: VillageAvatarId): AvatarDefinition {
  return VILLAGE_AVATARS.find((avatar) => avatar.id === id) ?? VILLAGE_AVATARS[0];
}

interface WaterAvatarProps {
  avatarId: VillageAvatarId;
  size?: number;
  celebrating?: boolean;
}

export default function WaterAvatar({ avatarId, size = 52, celebrating = false }: WaterAvatarProps) {
  const bob = useRef(new Animated.Value(0)).current;
  const avatar = getAvatarDefinition(avatarId);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: celebrating ? 360 : 900, useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: celebrating ? 360 : 900, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [bob, celebrating]);

  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, celebrating ? -10 : -4] });
  const scale = bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, celebrating ? 1.15 : 1.03, 1] });
  const iconSize = size * (avatar.id === 'nube' ? 0.72 : 0.82);

  return (
    <Animated.View style={[styles.wrap, { transform: [{ translateY }, { scale }] }]}>
      <View
        style={[
          styles.avatar,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: avatar.id === 'burbuja' ? 'rgba(186, 230, 253, 0.32)' : `${avatar.color}CC`,
            borderColor: avatar.color,
          },
        ]}
      >
        <Text style={[styles.icon, { fontSize: iconSize }]}>{avatar.icon}</Text>
        {avatar.id === 'gotita' && <Text style={[styles.face, { fontSize: size * 0.2 }]}>⌣</Text>}
        {avatar.id === 'burbuja' && <View style={styles.bubbleShine} />}
        {avatar.id === 'hielo' && <Text style={styles.sparkle}>✦</Text>}
        {avatar.id === 'nube' && <Text style={styles.rain}>˙ ˙</Text>}
      </View>
      {celebrating && <Text style={styles.celebration}>✦</Text>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    shadowColor: '#0B3954',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  icon: {
    lineHeight: 42,
    color: '#0EA5E9',
    fontWeight: '900',
  },
  face: {
    position: 'absolute',
    bottom: 7,
    color: '#0B3954',
    fontWeight: '900',
  },
  bubbleShine: {
    position: 'absolute',
    top: '19%',
    left: '22%',
    width: '20%',
    height: '20%',
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  sparkle: {
    position: 'absolute',
    top: 2,
    right: 4,
    color: '#FFFFFF',
    fontSize: 16,
  },
  rain: {
    position: 'absolute',
    bottom: -7,
    color: '#2F9BFF',
    fontSize: 15,
    letterSpacing: 3,
  },
  celebration: {
    position: 'absolute',
    top: -10,
    right: -8,
    color: '#F59E0B',
    fontSize: 20,
    fontWeight: '900',
  },
});

