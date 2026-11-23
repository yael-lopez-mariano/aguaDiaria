import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../constants/colors';
import { Direction, getPorts, isRotatable, TileKind, VillageTile as VillageTileData } from '../../constants/villageGame';

interface VillageTileProps {
  tile: VillageTileData;
  rotation: number;
  connected: boolean;
  connectedPorts: Direction[];
  leakDirections: Direction[];
  flowOpacity?: Animated.AnimatedInterpolation<number>;
  onPress?: () => void;
  onFocus?: () => void;
}

function leakStyle(direction: Direction) {
  if (direction === 0) return styles.leakNorth;
  if (direction === 1) return styles.leakEast;
  if (direction === 2) return styles.leakSouth;
  return styles.leakWest;
}

function TileArt({
  kind,
  rotation,
  connected,
  connectedPorts,
  leakDirections,
}: Pick<VillageTileProps, 'rotation' | 'connected' | 'connectedPorts' | 'leakDirections'> & { kind: TileKind }) {
  if (kind === 'empty') return <Text style={styles.grass}>·</Text>;
  if (kind === 'rock') return <Text style={styles.rock}>🪨</Text>;
  if (kind === 'source') {
    return (
      <View style={styles.sourceTank}>
        <Text style={styles.sourceDrop}>💧</Text>
        <Text style={styles.sourceLabel}>AGUA</Text>
      </View>
    );
  }
  if (kind === 'house') {
    return (
      <View style={styles.houseWrap}>
        <Text style={styles.house}>🏠</Text>
        {connected && <Text style={styles.houseDrop}>💧</Text>}
      </View>
    );
  }

  const ports = getPorts({ kind, initialRotation: 0, solutionRotation: 0 }, rotation);
  return (
    <View style={styles.pipeArt}>
      {ports.map((direction) => (
        <View
          key={direction}
          style={[
            styles.pipeArm,
            directionStyles[direction],
            connectedPorts.includes(direction) ? styles.pipeWater : styles.pipeDry,
          ]}
        />
      ))}
      <View style={[styles.pipeCenter, connected ? styles.pipeWater : styles.pipeDry]} />
      {leakDirections.map((direction) => (
        <Text key={direction} style={[styles.leak, leakStyle(direction)]}>
          💦
        </Text>
      ))}
    </View>
  );
}

export default function VillageTile({
  tile,
  rotation,
  connected,
  connectedPorts,
  leakDirections,
  flowOpacity,
  onPress,
  onFocus,
}: VillageTileProps) {
  const rotatable = isRotatable(tile.kind);
  const content = (
    <View style={[styles.cell, connected && styles.cellConnected, tile.kind === 'rock' && styles.cellRock]}>
      {connected && flowOpacity && (
        <Animated.View pointerEvents="none" style={[styles.flowGlow, { opacity: flowOpacity }]} />
      )}
      <TileArt
        kind={tile.kind}
        rotation={rotation}
        connected={connected}
        connectedPorts={connectedPorts}
        leakDirections={leakDirections}
      />
      {rotatable && <Text style={styles.rotateHint}>↻</Text>}
    </View>
  );

  if (!rotatable) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Girar tubería"
      onPress={onPress}
      onFocus={onFocus}
      style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    width: '100%',
    height: '100%',
  },
  pressed: {
    opacity: 0.72,
  },
  cell: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.53)',
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.19)',
  },
  cellConnected: {
    backgroundColor: 'rgba(186, 230, 253, 0.45)',
  },
  cellRock: {
    backgroundColor: 'rgba(148, 163, 184, 0.3)',
  },
  flowGlow: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#60C7FF',
  },
  pipeArt: {
    ...StyleSheet.absoluteFill,
  },
  pipeArm: {
    position: 'absolute',
    borderRadius: 4,
  },
  pipeCenter: {
    position: 'absolute',
    top: '34%',
    left: '34%',
    width: '32%',
    height: '32%',
    borderRadius: 7,
  },
  pipeDry: {
    backgroundColor: '#56758A',
  },
  pipeWater: {
    backgroundColor: '#168DDB',
    shadowColor: '#7DD3FC',
    shadowOpacity: 0.75,
    shadowRadius: 4,
    elevation: 2,
  },
  north: {
    top: 0,
    left: '42%',
    width: '16%',
    height: '50%',
  },
  east: {
    top: '42%',
    left: '50%',
    width: '50%',
    height: '16%',
  },
  south: {
    top: '50%',
    left: '42%',
    width: '16%',
    height: '50%',
  },
  west: {
    top: '42%',
    left: 0,
    width: '50%',
    height: '16%',
  },
  leak: {
    position: 'absolute',
    zIndex: 3,
    fontSize: 12,
  },
  leakNorth: {
    top: 0,
    left: '43%',
  },
  leakEast: {
    right: 0,
    top: '36%',
  },
  leakSouth: {
    bottom: 0,
    left: '43%',
  },
  leakWest: {
    left: 0,
    top: '36%',
  },
  rotateHint: {
    position: 'absolute',
    right: 3,
    bottom: 1,
    color: 'rgba(11,57,84,0.38)',
    fontSize: 11,
    fontWeight: '800',
  },
  grass: {
    color: 'rgba(34, 197, 94, 0.38)',
    fontSize: 20,
    fontWeight: '900',
  },
  rock: {
    fontSize: 23,
  },
  sourceTank: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '80%',
    height: '78%',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#0E7490',
    backgroundColor: '#7DD3FC',
  },
  sourceDrop: {
    fontSize: 21,
    lineHeight: 24,
  },
  sourceLabel: {
    fontSize: 7,
    fontWeight: '900',
    letterSpacing: 0.5,
    color: colors.textPrimary,
  },
  houseWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  house: {
    fontSize: 25,
  },
  houseDrop: {
    position: 'absolute',
    right: -6,
    bottom: -5,
    fontSize: 12,
  },
});

const directionStyles: Record<Direction, object> = {
  0: styles.north,
  1: styles.east,
  2: styles.south,
  3: styles.west,
};

