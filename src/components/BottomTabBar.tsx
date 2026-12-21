import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';

export type AppTab = 'home' | 'stats' | 'history' | 'game' | 'settings';

interface BottomTabBarProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

interface TabButtonProps {
  label: string;
  emoji: string;
  isActive: boolean;
  onPress: () => void;
}

function TabButton({ label, emoji, isActive, onPress }: TabButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.tabButton, pressed && styles.tabButtonPressed]}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={label}
    >
      {/* La pestaña activa lleva una "píldora" de color detrás del ícono. */}
      <View style={[styles.iconPill, isActive && styles.iconPillActive]}>
        <Text style={[styles.tabEmoji, isActive && styles.tabEmojiActive]}>{emoji}</Text>
      </View>
      <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Barra inferior simple para moverse entre las secciones de la app.
 * Como son pocas, basta con guardar cuál está activa en lugar de
 * añadir una librería de navegación completa.
 */
export default function BottomTabBar({ activeTab, onChangeTab }: BottomTabBarProps) {
  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <View style={styles.container} accessibilityRole="tablist">
        <TabButton
          label="Inicio"
          emoji="🏠"
          isActive={activeTab === 'home'}
          onPress={() => onChangeTab('home')}
        />
        <TabButton
          label="Estadísticas"
          emoji="📊"
          isActive={activeTab === 'stats'}
          onPress={() => onChangeTab('stats')}
        />
        <TabButton
          label="Historial"
          emoji="🕒"
          isActive={activeTab === 'history'}
          onPress={() => onChangeTab('history')}
        />
        <TabButton
          label="Jugar"
          emoji="🎮"
          isActive={activeTab === 'game'}
          onPress={() => onChangeTab('game')}
        />
        <TabButton
          label="Ajustes"
          emoji="⚙️"
          isActive={activeTab === 'settings'}
          onPress={() => onChangeTab('settings')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.card,
    shadowColor: '#0B3954',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
  },
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
    paddingBottom: 4,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 2,
  },
  tabButtonPressed: {
    opacity: 0.7,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 3,
    borderRadius: 14,
  },
  iconPillActive: {
    backgroundColor: colors.tealSoft,
  },
  tabEmoji: {
    fontSize: 20,
    opacity: 0.6,
  },
  tabEmojiActive: {
    opacity: 1,
  },
  tabLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabLabelActive: {
    color: colors.tealDark,
    fontWeight: '800',
  },
});
