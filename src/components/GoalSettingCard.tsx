import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { INFO } from '../constants/info';
import { GOAL_STEP_ML, MAX_GOAL_ML, MIN_GOAL_ML } from '../constants/water';
import { formatLiters } from '../utils/format';
import InfoButton from './InfoButton';

interface GoalSettingCardProps {
  goalMl: number;
  onChangeGoal: (newGoalMl: number) => void;
}

/**
 * Tarjeta que deja al usuario ajustar su meta diaria de hidratación en
 * pasos de 250 ml, dentro de un rango razonable (0.5 L a 5 L). El cambio
 * se guarda de inmediato en AsyncStorage, sin necesidad de un botón aparte.
 */
export default function GoalSettingCard({ goalMl, onChangeGoal }: GoalSettingCardProps) {
  const canDecrease = goalMl > MIN_GOAL_ML;
  const canIncrease = goalMl < MAX_GOAL_ML;

  const decrease = () => {
    if (canDecrease) onChangeGoal(Math.max(goalMl - GOAL_STEP_ML, MIN_GOAL_ML));
  };

  const increase = () => {
    if (canIncrease) onChangeGoal(Math.min(goalMl + GOAL_STEP_ML, MAX_GOAL_ML));
  };

  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Meta diaria 🎯</Text>
          <InfoButton info={INFO.goal} />
        </View>
        <Text style={styles.subtitle}>Ajusta cuánta agua quieres tomar cada día.</Text>
      </View>

      <View style={styles.controls}>
        <Pressable
          style={({ pressed }) => [styles.button, !canDecrease && styles.buttonDisabled, pressed && styles.pressed]}
          onPress={decrease}
          disabled={!canDecrease}
          accessibilityRole="button"
          accessibilityLabel="Bajar la meta 250 ml"
        >
          <Text style={styles.buttonText}>−</Text>
        </Pressable>

        <Text style={styles.goalText}>{formatLiters(goalMl)}</Text>

        <Pressable
          style={({ pressed }) => [styles.button, !canIncrease && styles.buttonDisabled, pressed && styles.pressed]}
          onPress={increase}
          disabled={!canIncrease}
          accessibilityRole="button"
          accessibilityLabel="Subir la meta 250 ml"
        >
          <Text style={styles.buttonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 16,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 18,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  textContainer: {
    flex: 1,
    marginRight: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: colors.tealLight,
  },
  pressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: colors.textOnPrimary,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 22,
  },
  goalText: {
    marginHorizontal: 12,
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    minWidth: 64,
    textAlign: 'center',
  },
});
