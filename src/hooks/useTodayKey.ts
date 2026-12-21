import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getTodayKey, msUntilNextDay } from '../utils/date';

/**
 * Devuelve la fecha de hoy ('YYYY-MM-DD') y se actualiza sola cuando cambia
 * el día: a medianoche si la app sigue abierta, o al volver a la app desde
 * segundo plano. Así "hoy" nunca se queda con los registros de ayer.
 */
export function useTodayKey(): string {
  const [todayKey, setTodayKey] = useState(getTodayKey);

  useEffect(() => {
    const refresh = () => setTodayKey(getTodayKey());
    const timeout = setTimeout(refresh, msUntilNextDay());
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timeout);
      subscription.remove();
    };
  }, [todayKey]);

  return todayKey;
}
