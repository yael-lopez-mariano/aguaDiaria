import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../constants/colors';
import { playGameSound } from '../../services/gameSounds';

interface GameTopBarProps {
  onBack: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

/** Barra superior de cada juego: volver a la Zona de juegos y activar/silenciar el sonido. */
export default function GameTopBar({ onBack, soundEnabled, onToggleSound }: GameTopBarProps) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => {
          playGameSound('tap');
          onBack();
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Volver a la Zona de juegos"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>← Zona de juegos</Text>
      </Pressable>
      <SoundToggle soundEnabled={soundEnabled} onToggleSound={onToggleSound} />
    </View>
  );
}

export function SoundToggle({ soundEnabled, onToggleSound }: Pick<GameTopBarProps, 'soundEnabled' | 'onToggleSound'>) {
  return (
    <Pressable
      onPress={onToggleSound}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: soundEnabled }}
      accessibilityLabel="Sonido de los juegos"
      style={({ pressed }) => [styles.button, styles.soundButton, !soundEnabled && styles.soundOff, pressed && styles.pressed]}
    >
      <Text style={styles.buttonText}>{soundEnabled ? '🔊 Sonido' : '🔇 Silencio'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  soundButton: {
    backgroundColor: '#ECFEFF',
  },
  soundOff: {
    backgroundColor: '#F1F5F9',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.7,
  },
});
