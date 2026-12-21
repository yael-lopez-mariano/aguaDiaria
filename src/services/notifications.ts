import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { colors } from '../constants/colors';
import { filterEntriesByDate, getAllEntries } from '../storage/waterStorage';
import { AppSettings, ReminderMoment } from '../types/settings';
import { DailySummary } from '../types/water';
import { getTodayKey } from '../utils/date';
import { formatAmount } from '../utils/format';
import { calculateDailySummary } from '../utils/waterSummary';

/**
 * Servicio de notificaciones locales de AguaDiaria.
 *
 * En Android/iOS usa expo-notifications para programar recordatorios reales.
 * En web (PWA) usa la Web Notifications API con setTimeout: mientras la app
 * esté abierta en el navegador, los avisos aparecen como notificaciones del
 * sistema desde el costado de la pantalla, igual que WhatsApp Web.
 */

// Para que una notificación se muestre mientras la app está abierta,
// expo-notifications necesita que le digamos cómo presentarla.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// v2 usa el sonido por defecto del sistema: el usuario lo controla desde
// los ajustes de su celular igual que cualquier otra app de mensajería.
// El canal v1 con sonido personalizado no se puede modificar en Android 8+,
// así que usamos un id distinto para que el OS cree uno nuevo.
const ANDROID_CHANNEL_ID = 'agua-diaria-v2';

interface ReminderSlotConfig {
  id: string;
  moment: ReminderMoment;
  title: string;
  isStillNeeded: (summary: DailySummary) => boolean;
  /** Mensaje con lo que falta para la meta; con 0 ml usa un mensaje sin cantidad. */
  buildBody: (remainingMl: number) => string;
}

/**
 * Los tres recordatorios del día. Cada uno define a qué momento del día
 * corresponde (para tomar su horario de `settings`), la condición que indica
 * si todavía debe sonar (para no insistir si el usuario ya registró agua en
 * ese momento del día), y cómo personalizar su mensaje según lo que le falte
 * para llegar a la meta.
 */
const REMINDER_SLOT_CONFIGS: ReminderSlotConfig[] = [
  {
    id: 'agua-recordatorio-manana',
    moment: 'morning',
    title: 'AguaDiaria 🌅',
    isStillNeeded: (summary) => !summary.drankInMorning,
    buildBody: (remainingMl) =>
      remainingMl > 0
        ? `💧 Buenos días. Para llegar a tu meta de hoy te faltan ${formatAmount(remainingMl)}. ¡Empieza el día con un buen vaso de agua!`
        : '💧 Buenos días. ¡Empieza el día con un buen vaso de agua!',
  },
  {
    id: 'agua-recordatorio-tarde',
    moment: 'afternoon',
    title: 'AguaDiaria ☀️',
    isStillNeeded: (summary) => !summary.drankInAfternoonOrNight,
    buildBody: (remainingMl) =>
      remainingMl > 0
        ? `🚰 Vas a la mitad del día y aún te faltan ${formatAmount(remainingMl)} para tu meta. Aprovecha y toma un poco de agua ahora.`
        : '🚰 Una pausa para hidratarte te ayuda a seguir con energía. ¡Toma un poco de agua!',
  },
  {
    id: 'agua-recordatorio-noche',
    moment: 'night',
    title: 'AguaDiaria 🌙',
    isStillNeeded: (summary) => !summary.drankInAfternoonOrNight,
    buildBody: (remainingMl) =>
      remainingMl > 0
        ? `🌙 Antes de dormir te faltan ${formatAmount(remainingMl)} para cerrar tu meta de hoy. Un último vaso de agua y listo.`
        : '🌙 Un último vaso de agua antes de dormir y a descansar.',
  },
];

// ── Invitación diaria a jugar ─────────────────────────────────────────────────
// Un aviso al día para que la persona se despeje unos minutos en la Zona de
// juegos. Al tocarlo la app abre directamente la pestaña Jugar.

export const GAME_INVITE_ID = 'agua-invitacion-juego';
const GAME_INVITE_TIME = { hour: 16, minute: 0 };
const GAME_INVITE_TITLE = '¡Vamos a jugar! 🎮';
const GAME_INVITE_MESSAGES = [
  '¿Un descanso de 2 minutos? Atrapa gotas, esquiva bombas y llena el termo 💧💣',
  'Tu récord te está esperando 🏆 Entra a la Zona de juegos y despéjate un rato',
  'Junta botellitas del mismo color antes de que se acabe el tiempo ✨ ¿Llegas a la meta?',
  'El pueblo sin agua te necesita 🏘️ Gira las tuberías y lleva agua a todas las casas',
  'Deja la pantalla de trabajo un momento y ven a jugar 💧 (y de paso toma agua)',
];

export function pickGameInviteMessage(): string {
  return GAME_INVITE_MESSAGES[Math.floor(Math.random() * GAME_INVITE_MESSAGES.length)];
}

/** Datos que lleva la notificación para saber qué pestaña abrir al tocarla. */
export const GAME_INVITE_DATA = { screen: 'game' } as const;

let openGameHandler: (() => void) | null = null;

/** App.tsx registra aquí cómo abrir la pestaña Juego (usado en web al hacer clic en el aviso). */
export function setOpenGameHandler(handler: (() => void) | null): void {
  openGameHandler = handler;
}

// ── Web notification support ──────────────────────────────────────────────────
// Mensajes con humor para gente que se pasa el día en la computadora.
// Cada momento tiene varias opciones: se elige una al azar para no repetir.

type WebMoment = 'morning' | 'afternoon' | 'night';

const WEB_FUNNY_MESSAGES: Record<WebMoment, Array<(r: string) => string>> = {
  morning: [
    (r) => `¿Ya encendiste la compu antes de hidratarte? Clásico. Te faltan ${r} — agua primero, después caos digital ☕`,
    (r) => `Buenos días, héroe del teclado 🖥️ Tu cerebro es 75% agua y hoy lo arrancaste con café. Te faltan ${r} 💧`,
    (r) => `Cargando sistema… ⚠️ Error: nivel de agua crítico. Bebe ${r} antes de abrir más pestañas`,
    (r) => `Primera tarea del día: ${r} de agua. Lo demás puede esperar (el correo también) 💧`,
  ],
  afternoon: [
    (r) => `Llevas horas mirando pantallas 👀 ¿Cuántos vasos tomaste? Exacto. Te faltan ${r} — Ctrl+Beber ya ⌨️`,
    (r) => `¿Cuántas pestañas abiertas? Muchas. ¿Vasos de agua tomados? Pocos. Te faltan ${r}, cierra una y ve por agua 💧`,
    (r) => `Spoiler: copiar y pegar no hidrata 🚰 Te faltan ${r} para tu meta. Para 30 segundos y ve por agua`,
    (r) => `Tu próxima reunión puede esperar. Un vaso de agua, no. Te faltan ${r} y tu cerebro ya lo nota 💡`,
    (r) => `Llevas más tiempo sin tomar agua que sin revisar el teléfono 📱 Te faltan ${r} — prioridades, amigo`,
  ],
  night: [
    (r) => `Antes de cerrar pestañas, abre el grifo 🌙 Te faltan ${r} para cerrar tu meta de hoy`,
    (r) => `El modo oscuro no hidrata 🖤 Te faltan ${r} — un vaso antes de apagar la compu y listo`,
    (r) => `Sobreviviste otra jornada de pantallas 🎉 Tu cerebro pide ${r} de agua antes de desconectarse`,
    (r) => `Último commit del día: ${r} de agua 💧 Después sí cierra todo y descansa`,
  ],
};

function pickWebMessage(moment: WebMoment, remainingMl: number): string {
  const pool = WEB_FUNNY_MESSAGES[moment];
  const fn = pool[Math.floor(Math.random() * pool.length)];
  return fn(formatAmount(remainingMl));
}

let webReminderTimeouts: ReturnType<typeof setTimeout>[] = [];

function clearWebReminderTimeouts(): void {
  webReminderTimeouts.forEach(clearTimeout);
  webReminderTimeouts = [];
}

async function requestWebNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

async function scheduleWebReminders(
  summary: DailySummary,
  settings: AppSettings,
  dailyGoalMl: number,
): Promise<void> {
  clearWebReminderTimeouts();
  if (!settings.notificationsEnabled) return;

  const granted = await requestWebNotificationPermission();
  if (!granted) return;

  const now = Date.now();
  const remainingMl = Math.max(dailyGoalMl - summary.totalMl, 0);

  for (const config of REMINDER_SLOT_CONFIGS) {
    // En web los avisos son solo de hoy: si ya llegaste a la meta, no hace falta insistir.
    if (remainingMl <= 0 || !config.isStillNeeded(summary)) continue;

    const { hour, minute } = settings.reminderTimes[config.moment];
    const triggerDate = getTodayAt(hour, minute);
    const delay = triggerDate.getTime() - now;

    if (delay <= 0) continue;

    const moment = config.moment as WebMoment;
    const timeout = setTimeout(() => {
      new Notification(config.title, {
        body: pickWebMessage(moment, remainingMl),
        icon: '/icon-192.png',
        badge: '/icon-192.png',
      });
    }, delay);

    webReminderTimeouts.push(timeout);
  }

  const inviteDelay = getTodayAt(GAME_INVITE_TIME.hour, GAME_INVITE_TIME.minute).getTime() - now;
  if (inviteDelay > 0) {
    webReminderTimeouts.push(
      setTimeout(() => {
        const notification = new Notification(GAME_INVITE_TITLE, {
          body: pickGameInviteMessage(),
          icon: '/icon-192.png',
          badge: '/icon-192.png',
        });
        notification.onclick = () => {
          window.focus();
          openGameHandler?.();
          notification.close();
        };
      }, inviteDelay),
    );
  }
}

// ── Native (Android / iOS) ────────────────────────────────────────────────────

/** En Android, las notificaciones necesitan un "canal" antes de poder mostrarse. */
export async function ensureAndroidNotificationChannelAsync(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Recordatorios de hidratación',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: colors.teal,
    // Sin sound personalizado: el OS usa el sonido de notificación que
    // el usuario tiene configurado en su celular (igual que WhatsApp, etc.)
  });
}

/**
 * Cancela cualquier recordatorio de hidratación programado, sin importar
 * el día u horario al que apunte. Se usa al "borrar todos los datos" en
 * Configuración: como la meta y los horarios vuelven a sus valores por
 * defecto, los recordatorios programados con la configuración anterior
 * quedarían "huérfanos" si no los cancelamos aquí.
 */
export function cancelAllWaterRemindersAsync(): Promise<void> {
  return enqueueSync(async () => {
    clearWebReminderTimeouts();
    // En web no hay notificaciones programadas en el sistema (y esta función
    // de expo-notifications lanza un error ahí): basta con limpiar los timeouts.
    if (Platform.OS !== 'web') {
      await Notifications.cancelAllScheduledNotificationsAsync();
    }
  });
}

/**
 * Cola de sincronización: App y la pantalla de Inicio pueden pedir
 * reprogramar casi al mismo tiempo (por ejemplo, al abrir la app o al
 * apagar los recordatorios). Si dos sincronizaciones se mezclaran, una
 * podía volver a programar un aviso que la otra acababa de cancelar;
 * en fila, la última siempre deja el estado correcto.
 */
let syncQueue: Promise<void> = Promise.resolve();

function enqueueSync(task: () => Promise<void>): Promise<void> {
  const run = syncQueue.catch(() => undefined).then(task);
  syncQueue = run.catch((error) => {
    console.warn('No se pudieron sincronizar los recordatorios:', error);
  });
  return syncQueue;
}

/** Resumen real de hoy leído del almacenamiento (para quien no lo tiene a mano, como App). */
async function loadTodaySummary(): Promise<DailySummary> {
  const entries = await getAllEntries();
  return calculateDailySummary(filterEntriesByDate(entries, getTodayKey()));
}

export interface NotificationPermissionState {
  granted: boolean;
  /** Si es `false`, el sistema ya no mostrará el diálogo de permiso de nuevo. */
  canAskAgain: boolean;
}

/** Consulta el estado actual del permiso de notificaciones, sin pedirlo. */
export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return { granted: false, canAskAgain: false };
    }
    return {
      granted: Notification.permission === 'granted',
      canAskAgain: Notification.permission === 'default',
    };
  }
  const current = await Notifications.getPermissionsAsync();
  return { granted: current.granted, canAskAgain: current.canAskAgain };
}

/** Muestra el diálogo del sistema para pedir permiso de notificaciones. */
export async function requestNotificationPermissionAsync(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return requestWebNotificationPermission();
  }
  const requested = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return requested.granted;
}

function getTodayAt(hour: number, minute: number): Date {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

/**
 * Sincroniza los tres recordatorios de hidratación y la invitación diaria a jugar.
 *
 * En nativo (Android / iOS) programa recordatorios DIARIOS repetitivos:
 * el OS los guarda y los dispara a su hora aunque la app esté cerrada,
 * igual que las alarmas. Así no hace falta tener la app abierta cada día.
 *
 * En web usa setTimeout (solo mientras la PWA está abierta en el navegador,
 * que es la limitación del navegador sin servidor push).
 *
 * Llamar esta función cada vez que cambie la hora, la meta o la config
 * de notificaciones para que el celular siempre tenga el horario correcto.
 * Las llamadas se atienden en orden (ver `enqueueSync`).
 *
 * @param summary Resumen de hoy; con `null` se lee de los registros guardados.
 */
export function syncWaterReminders(
  summary: DailySummary | null,
  settings: AppSettings,
  dailyGoalMl: number,
): Promise<void> {
  return enqueueSync(async () => {
    const todaySummary = summary ?? (await loadTodaySummary());
    if (Platform.OS === 'web') {
      await scheduleWebReminders(todaySummary, settings, dailyGoalMl);
      return;
    }
    await scheduleNativeReminders(todaySummary, settings, dailyGoalMl);
  });
}

async function scheduleNativeReminders(
  summary: DailySummary,
  settings: AppSettings,
  dailyGoalMl: number,
): Promise<void> {
  const now = Date.now();
  const remainingTodayMl = Math.max(dailyGoalMl - summary.totalMl, 0);
  // El canal debe existir antes de programar (App puede sincronizar sin que
  // Inicio lo haya creado, por ejemplo al activar los avisos en Configuración).
  if (settings.notificationsEnabled) await ensureAndroidNotificationChannelAsync();

  for (const config of REMINDER_SLOT_CONFIGS) {
    // Cancelamos primero para evitar duplicados al reprogramar.
    await Notifications.cancelScheduledNotificationAsync(config.id);

    if (!settings.notificationsEnabled) continue;

    const { hour, minute } = settings.reminderTimes[config.moment];
    // El aviso es diario: si su hora de hoy aún no llega, el próximo suena
    // hoy y usa lo que te falta ahora; si ya pasó, el próximo es mañana, que
    // empieza desde cero, así que el mensaje usa la meta completa.
    const firesToday = getTodayAt(hour, minute).getTime() > now;
    const remainingMl = firesToday ? remainingTodayMl : dailyGoalMl;

    await Notifications.scheduleNotificationAsync({
      identifier: config.id,
      content: {
        title: config.title,
        // Si el celular repite el aviso otro día sin que abras la app, se
        // muestra el último mensaje guardado (al abrirla se actualiza).
        body: config.buildBody(remainingMl),
        // Sin sound explícito: el canal v2 hereda el sonido del sistema.
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
      } as Parameters<typeof Notifications.scheduleNotificationAsync>[0]['trigger'],
    });
  }

  await Notifications.cancelScheduledNotificationAsync(GAME_INVITE_ID);
  if (!settings.notificationsEnabled) return;

  await Notifications.scheduleNotificationAsync({
    identifier: GAME_INVITE_ID,
    content: {
      title: GAME_INVITE_TITLE,
      body: pickGameInviteMessage(),
      data: GAME_INVITE_DATA,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: GAME_INVITE_TIME.hour,
      minute: GAME_INVITE_TIME.minute,
      channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
    } as Parameters<typeof Notifications.scheduleNotificationAsync>[0]['trigger'],
  });
}
