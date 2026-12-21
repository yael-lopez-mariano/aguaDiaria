import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import BottomTabBar, { AppTab } from './src/components/BottomTabBar';
import WaterBackground from './src/components/WaterBackground';
import { colors } from './src/constants/colors';
import { DAILY_GOAL_ML } from './src/constants/water';
import { DEFAULT_SETTINGS } from './src/constants/settings';
import { useAppSettings } from './src/hooks/useAppSettings';
import { useDailyGoal } from './src/hooks/useDailyGoal';
import { useUserName } from './src/hooks/useUserName';
import GameScreen from './src/screens/GameScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import HomeScreen from './src/screens/HomeScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import StatsScreen from './src/screens/StatsScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import {
  cancelAllWaterRemindersAsync,
  GAME_INVITE_DATA,
  setOpenGameHandler,
  syncWaterReminders,
} from './src/services/notifications';
import { clearAllGameData } from './src/storage/arcadeStorage';
import { clearAllEntries } from './src/storage/waterStorage';

/**
 * Punto de entrada de AguaDiaria.
 *
 * Aquí viven la meta diaria, la configuración general y el nombre del
 * usuario (a través de `useDailyGoal`, `useAppSettings` y `useUserName`),
 * porque varias pantallas necesitan ver siempre los mismos valores.
 * También decide qué pantalla mostrar: mientras no haya un nombre guardado
 * se muestra la bienvenida (solo la primera vez); después, como la app
 * tiene pocas secciones, basta con una barra inferior simple en lugar de
 * instalar una librería de navegación completa.
 */
export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const { dailyGoalMl, isLoadingGoal, updateDailyGoal } = useDailyGoal();
  const { settings, isLoadingSettings, updateSettings } = useAppSettings();
  const { userName, isLoadingUserName, saveUserName, resetUserName } = useUserName();
  const isLoading = isLoadingUserName || isLoadingSettings || isLoadingGoal;

  // Cuando el usuario cambia la hora de recordatorio en Configuración,
  // HomeScreen está desmontado y no puede reprogramar. Este efecto lo hace
  // desde App.tsx para que el cambio surta efecto de inmediato en el celular.
  // Esperamos a que carguen la meta y la configuración guardadas: antes se
  // programaba un instante con los valores por defecto (aunque el usuario
  // hubiera apagado los avisos). El resumen de hoy (`null`) lo lee el servicio.
  useEffect(() => {
    if (isLoading || Platform.OS === 'web') return;
    syncWaterReminders(null, settings, dailyGoalMl);
  }, [isLoading, settings, dailyGoalMl]);

  // Al tocar la notificación "¡Vamos a jugar!" abrimos directo la pestaña Juego.
  useEffect(() => {
    if (Platform.OS === 'web') {
      setOpenGameHandler(() => setActiveTab('game'));
      return () => setOpenGameHandler(null);
    }
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.notification.request.content.data?.screen === GAME_INVITE_DATA.screen) {
        setActiveTab('game');
      }
    });
    return () => subscription.remove();
  }, []);

  const handleClearAllData = useCallback(async () => {
    try {
      await clearAllEntries();
      await clearAllGameData();
      await updateDailyGoal(DAILY_GOAL_ML);
      await updateSettings(DEFAULT_SETTINGS);
      // Cancelamos los recordatorios programados con la configuración anterior:
      // si no lo hiciéramos, quedarían "huérfanos" sonando con horarios viejos.
      await cancelAllWaterRemindersAsync();
    } catch (error) {
      console.warn('No se pudo borrar todo por completo:', error);
    } finally {
      // Pase lo que pase, borramos el nombre y volvemos a Inicio: así la app
      // queda como recién instalada, bienvenida incluida. (Antes, en la
      // versión web, un error al cancelar avisos dejaba este paso sin hacer.)
      await resetUserName();
      setActiveTab('home');
    }
  }, [updateDailyGoal, updateSettings, resetUserName]);

  // Todavía no sabemos si hay un nombre guardado (ni la meta y la
  // configuración): esperamos antes de decidir qué mostrar, para no hacer
  // parpadear la bienvenida ni mostrar un instante la meta por defecto.
  if (isLoading) {
    return null;
  }

  if (!userName) {
    return (
      <SafeAreaProvider>
        <WelcomeScreen onSubmit={saveUserName} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <WaterBackground />
        {activeTab === 'home' && (
          <HomeScreen dailyGoalMl={dailyGoalMl} settings={settings} userName={userName} />
        )}
        {activeTab === 'stats' && (
          <StatsScreen dailyGoalMl={dailyGoalMl} onChangeGoal={updateDailyGoal} />
        )}
        {activeTab === 'history' && <HistoryScreen />}
        {activeTab === 'game' && <GameScreen />}
        {activeTab === 'settings' && (
          <SettingsScreen
            dailyGoalMl={dailyGoalMl}
            onChangeGoal={updateDailyGoal}
            settings={settings}
            onChangeSettings={updateSettings}
            onClearAllData={handleClearAllData}
          />
        )}
        <BottomTabBar activeTab={activeTab} onChangeTab={setActiveTab} />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
