import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, AppStateStatus, ScrollView, StatusBar, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import DailySummaryCard from '../components/DailySummaryCard';
import MotivationalMessage from '../components/MotivationalMessage';
import NotificationPermissionBanner from '../components/NotificationPermissionBanner';
import QuickAddGrid from '../components/QuickAddGrid';
import TodayHistoryList from '../components/TodayHistoryList';
import WaterProgress from '../components/WaterProgress';
import { colors } from '../constants/colors';
import { useTodayKey } from '../hooks/useTodayKey';
import { useWaterReminders } from '../hooks/useWaterReminders';
import { addWaterEntry, filterEntriesByDate, getAllEntries } from '../storage/waterStorage';
import { AppSettings } from '../types/settings';
import { WaterEntry } from '../types/water';
import { calculateDailySummary } from '../utils/waterSummary';

interface HomeScreenProps {
  dailyGoalMl: number;
  settings: AppSettings;
  userName: string | null;
}

/**
 * Pantalla principal de AguaDiaria.
 *
 * Se encarga de:
 *  - cargar los registros guardados al abrir la app (y al volver de segundo plano),
 *  - cambiar solo de día a medianoche (con `useTodayKey`), aunque la app siga abierta,
 *  - guardar un nuevo registro cuando el usuario toca un botón rápido,
 *  - calcular el resumen del día a partir de esos registros,
 *  - y, a través de `useWaterReminders`, mantener sincronizados los
 *    recordatorios de hidratación con ese resumen.
 *
 * La meta diaria (`dailyGoalMl`) viene de App, que la comparte con la
 * pantalla de Estadísticas para que ambas siempre vean el mismo valor.
 */
export default function HomeScreen({ dailyGoalMl, settings, userName }: HomeScreenProps) {
  const [allEntries, setAllEntries] = useState<WaterEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const todayKey = useTodayKey();

  const loadEntries = useCallback(async () => {
    setAllEntries(await getAllEntries());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  // Al volver de segundo plano releemos los registros por si cambiaron.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        loadEntries();
      }
    });
    return () => subscription.remove();
  }, [loadEntries]);

  const handleAddWater = useCallback(async (amountMl: number) => {
    setAllEntries(await addWaterEntry(amountMl));
  }, []);

  const todayEntries = useMemo(() => filterEntriesByDate(allEntries, todayKey), [allEntries, todayKey]);
  const summary = useMemo(() => calculateDailySummary(todayEntries), [todayEntries]);
  const { permissionStatus, requestPermission } = useWaterReminders(summary, settings, dailyGoalMl, !isLoading);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <MotivationalMessage userName={userName} />

        {!isLoading && (
          <>
            {/* Si el usuario apagó los recordatorios, no le insistimos con el permiso. */}
            {settings.notificationsEnabled && (
              <NotificationPermissionBanner status={permissionStatus} onRequestPermission={requestPermission} />
            )}
            <WaterProgress totalMl={summary.totalMl} goalMl={dailyGoalMl} />
            <QuickAddGrid onAdd={handleAddWater} />
            <DailySummaryCard summary={summary} />
            <TodayHistoryList entries={todayEntries} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 24,
  },
});
