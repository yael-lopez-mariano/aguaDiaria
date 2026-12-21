import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { GOAL_PRESETS_ML, GOAL_STEP_ML, MAX_GOAL_ML, MIN_GOAL_ML } from '../constants/water';
import { formatLiters } from '../utils/format';

interface GoalPresetSelectorProps {
  goalMl: number;
  onChangeGoal: (newGoalMl: number) => void;
}

/**
 * Selector de meta diaria: ofrece tres metas comunes (1.5 L, 2 L, 2.5 L)
 * para elegir con un toque, y un ajuste fino con −/+ de 250 ml para
 * quien prefiera una meta personalizada (se marca como "Personalizada"
 * cuando el valor no coincide con ninguno de los preestablecidos).
 */
export default function GoalPresetSelector({ goalMl, onChangeGoal }: GoalPresetSelectorProps) {
  const isCustom = !GOAL_PRESETS_ML.includes(goalMl);
  const canDecrease = goalMl > MIN_GOAL_ML;
  const canIncrease = goalMl < MAX_GOAL_ML;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Meta diaria 🎯</Text>
      <Text style={styles.subtitle}>Elige una meta rápida o ajústala a tu gusto.</Text>

      <View style={styles.presetRow}>
        {GOAL_PRESETS_ML.map((preset) => {
          const isSelected = goalMl === preset;
          return (
            <Pressable
              key={preset}
              style={({ pressed }) => [styles.presetChip, isSelected && styles.presetChipSelected, pressed && styles.pressed]}
              onPress={() => onChangeGoal(preset)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Meta de ${formatLiters(preset)}`}
            >
              <Text style={[styles.presetText, isSelected && styles.presetTextSelected]}>
                {formatLiters(preset)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.customRow}>
        <Pressable
          style={({ pressed }) => [styles.stepButton, !canDecrease && styles.stepButtonDisabled, pressed && styles.pressed]}
          onPress={() => onChangeGoal(Math.max(goalMl - GOAL_STEP_ML, MIN_GOAL_ML))}
          disabled={!canDecrease}
          accessibilityRole="button"
          accessibilityLabel="Bajar la meta 250 ml"
        >
          <Text style={styles.stepButtonText}>−</Text>
        </Pressable>

        <View style={styles.customLabel}>
          <Text style={styles.customValue}>{formatLiters(goalMl)}</Text>
          {isCustom && <Text style={styles.customBadge}>Personalizada</Text>}
        </View>

        <Pressable
          style={({ pressed }) => [styles.stepButton, !canIncrease && styles.stepButtonDisabled, pressed && styles.pressed]}
          onPress={() => onChangeGoal(Math.min(goalMl + GOAL_STEP_ML, MAX_GOAL_ML))}
          disabled={!canIncrease}
          accessibilityRole="button"
          accessibilityLabel="Subir la meta 250 ml"
        >
          <Text style={styles.stepButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 24,
    marginTop: 20,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 18,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textSecondary,
  },
  presetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  presetChip: {
    flex: 1,
    marginHorizontal: 3,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  presetChipSelected: {
    backgroundColor: colors.teal,
    borderColor: colors.tealDark,
  },
  pressed: {
    opacity: 0.8,
  },
  presetText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  presetTextSelected: {
    color: colors.textOnPrimary,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonDisabled: {
    backgroundColor: colors.tealLight,
  },
  stepButtonText: {
    color: colors.textOnPrimary,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 22,
  },
  customLabel: {
    alignItems: 'center',
    marginHorizontal: 18,
    minWidth: 96,
  },
  customValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  customBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.tealSoft,
    fontSize: 11,
    fontWeight: '800',
    color: colors.tealDark,
  },
});
