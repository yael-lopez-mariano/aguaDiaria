import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors, gradients } from '../constants/colors';
import { INFO } from '../constants/info';
import { formatLiters } from '../utils/format';
import InfoButton from './InfoButton';

interface WaterProgressProps {
  totalMl: number;
  goalMl: number;
}

const TANK_HEIGHT = 150;
/** Marcas de nivel del tanque (25 %, 50 % y 75 % de la meta). */
const TICKS = [0.25, 0.5, 0.75];

/**
 * Representa el progreso del día como un "tanque" que se va llenando
 * de agua. La altura del agua se anima cada vez que cambia el total,
 * dando una sensación agradable de "llenado" en vez de un salto brusco.
 *
 * El texto se muestra junto al tanque (no encima) para que siga siendo
 * legible incluso cuando el agua sube hasta arriba, y dice cuánto falta
 * para la meta (o la celebra cuando ya se cumplió).
 */
export default function WaterProgress({ totalMl, goalMl }: WaterProgressProps) {
  const progress = Math.min(totalMl / goalMl, 1);
  const fillAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const previousTotalRef = useRef(totalMl);

  useEffect(() => {
    Animated.timing(fillAnim, {
      toValue: progress,
      duration: 700,
      useNativeDriver: false, // animamos 'height', que no soporta el driver nativo
    }).start();
  }, [progress, fillAnim]);

  // Cada vez que el total sube (el usuario acaba de registrar agua), el
  // tanque da un pequeño "salto" de celebración antes de volver a su tamaño.
  useEffect(() => {
    if (totalMl > previousTotalRef.current) {
      pulseAnim.setValue(1);
      Animated.sequence([
        Animated.spring(pulseAnim, { toValue: 1.08, useNativeDriver: true, speed: 40, bounciness: 14 }),
        Animated.spring(pulseAnim, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 8 }),
      ]).start();
    }
    previousTotalRef.current = totalMl;
  }, [totalMl, pulseAnim]);

  const animatedHeight = fillAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TANK_HEIGHT],
  });

  const goalReached = totalMl >= goalMl;
  const remainingMl = Math.max(goalMl - totalMl, 0);
  const litersText = `${(totalMl / 1000).toFixed(2)} L`;
  const percentText = goalReached ? '¡Meta cumplida! 🎉' : `${Math.round(progress * 100)}% de tu meta`;
  const goalText = goalReached
    ? `Meta diaria: ${formatLiters(goalMl)}`
    : `Te faltan ${formatLiters(remainingMl)} de ${formatLiters(goalMl)}`;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.tank, goalReached && styles.tankFull, { transform: [{ scale: pulseAnim }] }]}
        accessible
        accessibilityLabel={`Llevas ${litersText} de ${formatLiters(goalMl)}`}
      >
        <Animated.View style={[styles.fillWrapper, { height: animatedHeight }]}>
          <LinearGradient
            colors={gradients.progress}
            start={{ x: 0, y: 1 }}
            end={{ x: 0, y: 0 }}
            style={styles.fill}
          />
          <View style={styles.surface} />
        </Animated.View>
        {TICKS.map((tick) => (
          <View key={tick} pointerEvents="none" style={[styles.tick, { bottom: TANK_HEIGHT * tick - 3 }]} />
        ))}
      </Animated.View>

      <View style={styles.info}>
        <View style={styles.dropRow}>
          <Text style={styles.dropEmoji}>💧</Text>
          <InfoButton info={INFO.progress} />
        </View>
        <Text style={styles.totalText}>{litersText}</Text>
        <Text style={[styles.percentText, goalReached && styles.percentTextDone]}>{percentText}</Text>
        <Text style={styles.goalText}>{goalText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    paddingHorizontal: 24,
  },
  tank: {
    width: 92,
    height: TANK_HEIGHT,
    borderRadius: 26,
    borderWidth: 3,
    borderColor: colors.primaryLight,
    backgroundColor: colors.card,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 3,
  },
  tankFull: {
    borderColor: colors.success,
  },
  surface: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  tick: {
    position: 'absolute',
    right: 0,
    width: 18,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(21, 101, 192, 0.25)',
  },
  fillWrapper: {
    width: '100%',
    overflow: 'hidden',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  fill: {
    flex: 1,
    width: '100%',
  },
  info: {
    marginLeft: 20,
    flexShrink: 1,
  },
  dropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  dropEmoji: {
    fontSize: 24,
  },
  totalText: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  percentText: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: '700',
    color: colors.tealDark,
  },
  percentTextDone: {
    color: colors.successDark,
  },
  goalText: {
    marginTop: 6,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
