import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import GameTopBar from '../components/game/GameTopBar';
import WaterBottle from '../components/game/WaterBottle';
import CharacterStage from '../components/game/characters/CharacterStage';
import { CharacterId, EmoteId } from '../components/game/characters/types';
import {
  applyGravity,
  areNeighbors,
  Board,
  BOTTLE_LEVELS,
  BottleLevel,
  ClearStep,
  createBoard,
  findMatches,
  findPossibleMove,
  getScoreStars,
  Pos,
  resolveMatches,
  resolveSpecialSwap,
  shuffleBoard,
  SPECIAL_INFO,
  swapCells,
} from '../constants/bottleGame';
import { colors } from '../constants/colors';
import { playGameSound } from '../services/gameSounds';
import {
  BottleGameData,
  EMPTY_BOTTLE_DATA,
  getBottleGameData,
  isBottleLevelUnlocked,
  saveBottleGameResult,
} from '../storage/bottleGameStorage';

interface BottleGameScreenProps {
  onBack: () => void;
  characterId: CharacterId;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

type Phase = 'menu' | 'playing' | 'paused' | 'result';

interface Popup {
  key: number;
  text: string;
}

const HINT_DELAY_MS = 6000;
/** Piezas de muestra en la portada: dos botellas y dos dulces. */
const HERO_CANDIES = [null, 'lollipopRow', 'rainbow', 'bonbon'] as const;
/** Fondo de las tarjetas de niveles bloqueados (gris pizarra, legible con texto blanco). */
const LOCKED_GRADIENT = ['#475569', '#64748B', '#94A3B8'] as const;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function starsText(stars: number) {
  return '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
}

/**
 * "Botellas brillantes": combina 3 o más botellas de agua del mismo color
 * antes de que se acabe el tiempo. Las combinaciones grandes dejan dulces
 * especiales (paleta, bombón y gomita arcoíris; ver constants/bottleGame.ts).
 * Si al terminar el tiempo no llegaste a la meta de puntos, pierdes.
 */
export default function BottleGameScreen({ onBack, characterId, soundEnabled, onToggleSound }: BottleGameScreenProps) {
  const [data, setData] = useState<BottleGameData>(EMPTY_BOTTLE_DATA);
  const [phase, setPhase] = useState<Phase>('menu');
  const [level, setLevel] = useState<BottleLevel>(BOTTLE_LEVELS[0]);
  const [board, setBoard] = useState<Board>([]);
  const [spawnOffsets, setSpawnOffsets] = useState<Record<number, number>>({});
  const [clearing, setClearing] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<Pos | null>(null);
  const [hint, setHint] = useState<[Pos, Pos] | null>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [emote, setEmote] = useState<{ id: EmoteId; key: number } | null>(null);
  const [boardArea, setBoardArea] = useState({ width: 0, height: 0 });
  const [result, setResult] = useState<{ score: number; stars: number; newBest: boolean } | null>(null);

  // Refs para la lógica asíncrona (cascadas y reloj) sin depender de renders.
  const boardRef = useRef<Board>([]);
  const busyRef = useRef(false);
  const scoreRef = useRef(0);
  const endAtRef = useRef(0);
  const remainingRef = useRef(0);
  const timeUpRef = useRef(false);
  const gameIdRef = useRef(0);
  const phaseRef = useRef<Phase>('menu');
  const targetReachedRef = useRef(false);
  const lastActionRef = useRef(0);
  const lastTickRef = useRef(0);
  const selectedRef = useRef<Pos | null>(null);
  const popupAnim = useRef(new Animated.Value(0)).current;

  phaseRef.current = phase;
  selectedRef.current = selected;

  useEffect(() => {
    getBottleGameData().then(setData);
    return () => {
      gameIdRef.current += 1; // cancela cualquier cascada pendiente al salir
    };
  }, []);

  const size = level.size;
  const cell = boardArea.width > 0 ? Math.floor(Math.min(boardArea.width - 16, boardArea.height - 16, 520) / size) : 0;
  const boardPixels = cell * size;

  const updateBoard = useCallback((next: Board, offsets: Record<number, number> = {}) => {
    boardRef.current = next;
    setSpawnOffsets(offsets);
    setBoard(next);
  }, []);

  const showPopup = useCallback(
    (text: string) => {
      setPopup({ key: Date.now(), text });
      popupAnim.setValue(0);
      Animated.timing(popupAnim, { toValue: 1, duration: 900, useNativeDriver: true }).start();
    },
    [popupAnim],
  );

  const celebrate = (id: EmoteId) => setEmote({ id, key: Date.now() });

  // ── Fin de la partida ──────────────────────────────────────────────
  const finishGame = useCallback(async () => {
    if (phaseRef.current === 'result') return;
    phaseRef.current = 'result';
    const finalScore = scoreRef.current;
    const stars = getScoreStars(level, finalScore);
    const previousBest = data.bestScores[level.id] ?? 0;
    setSelected(null);
    setHint(null);
    setResult({ score: finalScore, stars, newBest: finalScore > previousBest });
    setPhase('result');
    if (stars > 0) {
      playGameSound('win');
      celebrate('dance');
    } else {
      playGameSound('gameover');
    }
    setData(await saveBottleGameResult(level.id, finalScore));
  }, [level, data.bestScores]);

  // ── Inicio ─────────────────────────────────────────────────────────
  const startLevel = useCallback(
    (next: BottleLevel) => {
      playGameSound('tap');
      gameIdRef.current += 1;
      const fresh = createBoard(next.size, next.colors);
      const offsets: Record<number, number> = {};
      fresh.flat().forEach((bottle) => {
        if (bottle) offsets[bottle.id] = next.size;
      });
      setLevel(next);
      updateBoard(fresh, offsets);
      setClearing(new Set());
      setSelected(null);
      setHint(null);
      setScore(0);
      setPopup(null);
      setBanner(null);
      setResult(null);
      scoreRef.current = 0;
      busyRef.current = false;
      timeUpRef.current = false;
      targetReachedRef.current = false;
      lastTickRef.current = 0;
      lastActionRef.current = Date.now();
      endAtRef.current = Date.now() + next.seconds * 1000;
      setTimeLeft(next.seconds);
      setPhase('playing');
    },
    [updateBoard],
  );

  // ── Reloj, sonido de los últimos segundos y pistas ─────────────────
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = setInterval(() => {
      const now = Date.now();
      const left = Math.max(0, (endAtRef.current - now) / 1000);
      setTimeLeft(left);
      const whole = Math.ceil(left);
      if (whole <= 5 && whole > 0 && whole !== lastTickRef.current) {
        lastTickRef.current = whole;
        playGameSound('tick');
      }
      if (left <= 0 && !timeUpRef.current) {
        timeUpRef.current = true;
        if (!busyRef.current) finishGame();
      }
      if (!busyRef.current && now - lastActionRef.current > HINT_DELAY_MS) {
        setHint((current) => current ?? findPossibleMove(boardRef.current));
      }
    }, 100);
    return () => clearInterval(interval);
  }, [phase, finishGame]);

  const pauseGame = useCallback((withSound = true) => {
    if (phaseRef.current !== 'playing') return;
    if (withSound) playGameSound('tap');
    remainingRef.current = Math.max(0, endAtRef.current - Date.now());
    phaseRef.current = 'paused';
    setPhase('paused');
  }, []);

  // Si sales de la app (llamada, otra app, bloqueo de pantalla) el reloj se
  // pausa solo: el tiempo no debe correr mientras no estás jugando.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pauseGame(false);
    });
    return () => subscription.remove();
  }, [pauseGame]);

  const resumeGame = () => {
    playGameSound('tap');
    endAtRef.current = Date.now() + remainingRef.current;
    lastActionRef.current = Date.now();
    setPhase('playing');
  };

  // ── Cascadas: limpiar, caer, rellenar y repetir ────────────────────
  const runCascade = useCallback(
    async (start: Board, preferred: Pos[], firstStep: ClearStep | null = null) => {
      const gameId = gameIdRef.current;
      let current = start;
      let chain = 1;
      let pending = firstStep;
      for (;;) {
        // El primer paso puede venir de activar dulces al intercambiarlos.
        const step = pending ?? resolveMatches(current, chain, preferred);
        pending = null;
        if (!step) break;
        preferred = [];

        if (step.activated.length > 0) {
          playGameSound('blast');
          celebrate(step.activated.some((candy) => candy.kind === 'rainbow') ? 'party' : 'spin');
        } else if (step.created.length > 0) {
          playGameSound('shine');
          celebrate('jump');
        } else {
          playGameSound('match');
        }

        const clearedIds = new Set(
          step.cleared.map((pos) => current[pos.row][pos.col]?.id).filter((id): id is number => id !== undefined),
        );
        // Las botellas que se convierten en dulce también se encogen antes de cambiar.
        step.created.forEach(({ pos }) => {
          const id = current[pos.row][pos.col]?.id;
          if (id !== undefined) clearedIds.add(id);
        });
        setClearing(clearedIds);

        scoreRef.current += step.points;
        setScore(scoreRef.current);
        const candyName = step.created[0] ? SPECIAL_INFO[step.created[0].bottle.special!].name : null;
        showPopup(
          chain > 1
            ? `+${step.points}  ¡Combo x${Math.min(chain, 5)}!`
            : candyName
              ? `+${step.points}  ¡${candyName}!`
              : `+${step.points}`,
        );
        if (!targetReachedRef.current && scoreRef.current >= level.target) {
          targetReachedRef.current = true;
          setBanner('¡Meta alcanzada! Sigue sumando para más ⭐');
          setTimeout(() => playGameSound('levelup'), 250);
          celebrate('party');
        }

        await sleep(230);
        if (gameId !== gameIdRef.current) return;
        setClearing(new Set());
        updateBoard(step.board);

        await sleep(90);
        if (gameId !== gameIdRef.current) return;
        const fall = applyGravity(step.board, level.colors);
        updateBoard(fall.board, fall.spawnOffsets);
        current = fall.board;

        await sleep(330);
        if (gameId !== gameIdRef.current) return;
        chain += 1;
      }

      if (!findPossibleMove(current)) {
        setBanner('Sin movimientos: ¡revolviendo botellas!');
        await sleep(500);
        if (gameId !== gameIdRef.current) return;
        current = shuffleBoard(current);
        updateBoard(current);
        await sleep(300);
        if (gameId !== gameIdRef.current) return;
        setBanner(targetReachedRef.current ? '¡Meta alcanzada! Sigue sumando para más ⭐' : null);
      }

      busyRef.current = false;
      if (timeUpRef.current) finishGame();
    },
    [level, updateBoard, showPopup, finishGame],
  );

  const attemptSwap = useCallback(
    async (a: Pos, b: Pos) => {
      if (busyRef.current || phaseRef.current !== 'playing' || timeUpRef.current) return;
      const n = boardRef.current.length;
      if (b.row < 0 || b.col < 0 || b.row >= n || b.col >= n || !areNeighbors(a, b)) return;

      busyRef.current = true;
      lastActionRef.current = Date.now();
      setSelected(null);
      setHint(null);
      const gameId = gameIdRef.current;
      const before = boardRef.current;
      const swapped = swapCells(before, a, b);
      updateBoard(swapped);
      await sleep(180);
      if (gameId !== gameIdRef.current) return;

      // Usar la gomita arcoíris o juntar dos dulces vale aunque no haya línea.
      const specialStep = resolveSpecialSwap(swapped, a, b);
      if (!specialStep && findMatches(swapped).length === 0) {
        playGameSound('nope');
        updateBoard(before);
        await sleep(180);
        busyRef.current = false;
        if (timeUpRef.current) finishGame();
        return;
      }
      await runCascade(swapped, [a, b], specialStep);
    },
    [updateBoard, runCascade, finishGame],
  );

  const handleTap = useCallback(
    (pos: Pos) => {
      if (busyRef.current || phaseRef.current !== 'playing') return;
      const current = selectedRef.current;
      if (current && areNeighbors(current, pos)) {
        attemptSwap(current, pos);
      } else if (current && current.row === pos.row && current.col === pos.col) {
        setSelected(null);
      } else {
        playGameSound('tap');
        setSelected(pos);
      }
    },
    [attemptSwap],
  );

  // ── Gestos: deslizar una botella hacia su vecina, o tocar dos botellas ──
  const gesture = useRef({ start: null as Pos | null, done: false });
  const handlersRef = useRef({ handleTap, attemptSwap, cell });
  handlersRef.current = { handleTap, attemptSwap, cell };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          const { cell: side } = handlersRef.current;
          if (side <= 0) return;
          const { locationX, locationY } = event.nativeEvent;
          const n = boardRef.current.length;
          const pos = { row: Math.floor(locationY / side), col: Math.floor(locationX / side) };
          const inside = pos.row >= 0 && pos.col >= 0 && pos.row < n && pos.col < n;
          gesture.current = { start: inside ? pos : null, done: false };
        },
        onPanResponderMove: (_, state) => {
          const { start, done } = gesture.current;
          const { cell: side, attemptSwap: swap } = handlersRef.current;
          if (!start || done) return;
          const threshold = Math.max(12, side * 0.35);
          if (Math.abs(state.dx) < threshold && Math.abs(state.dy) < threshold) return;
          gesture.current.done = true;
          const target =
            Math.abs(state.dx) > Math.abs(state.dy)
              ? { row: start.row, col: start.col + Math.sign(state.dx) }
              : { row: start.row + Math.sign(state.dy), col: start.col };
          swap(start, target);
        },
        onPanResponderRelease: () => {
          const { start, done } = gesture.current;
          if (start && !done) handlersRef.current.handleTap(start);
          gesture.current = { start: null, done: false };
        },
      }),
    [],
  );

  const onBoardAreaLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setBoardArea((current) => (current.width === width && current.height === height ? current : { width, height }));
  };

  const leaveToMenu = () => {
    gameIdRef.current += 1;
    busyRef.current = false;
    playGameSound('tap');
    setPhase('menu');
  };

  // ── Menú de niveles ────────────────────────────────────────────────
  if (phase === 'menu') {
    const totalStars = BOTTLE_LEVELS.reduce((sum, candidate) => sum + (data.levelStars[candidate.id] ?? 0), 0);
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <GameTopBar onBack={onBack} soundEnabled={soundEnabled} onToggleSound={onToggleSound} />
        <ScrollView contentContainerStyle={styles.menuContent} showsVerticalScrollIndicator={false}>
          <LinearGradient colors={['#1E1B4B', '#4338CA', '#38BDF8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.heroBottles}>
              {[0, 1, 3, 4].map((color, index) => (
                <View key={color} style={{ width: 44, height: 44 }}>
                  <WaterBottle color={color} special={HERO_CANDIES[index]} size={44} row={0} col={0} spawnOffset={1} clearing={false} selected={false} hinted={false} />
                </View>
              ))}
            </View>
            <Text style={styles.heroTitle}>Botellas brillantes</Text>
            <Text style={styles.heroText}>
              Junta 3 o más botellitas del mismo color. ¡Las combinaciones grandes se convierten en dulces especiales!
            </Text>
            <View style={styles.heroStats}>
              <Text style={styles.heroStat}>⭐ {totalStars}/{BOTTLE_LEVELS.length * 3}</Text>
              <Text style={styles.heroStat}>🎮 {data.gamesPlayed} partidas</Text>
            </View>
          </LinearGradient>

          <Text style={styles.sectionTitle}>Niveles</Text>
          {BOTTLE_LEVELS.map((candidate) => {
            const unlocked = isBottleLevelUnlocked(data, candidate.id);
            const stars = data.levelStars[candidate.id] ?? 0;
            const best = data.bestScores[candidate.id];
            return (
              <Pressable
                key={candidate.id}
                disabled={!unlocked}
                onPress={() => startLevel(candidate)}
                style={({ pressed }) => [styles.levelWrap, pressed && styles.pressed]}
              >
                <LinearGradient
                  colors={unlocked ? candidate.gradient : LOCKED_GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.levelCard}
                >
                  <View style={styles.levelNumber}>
                    <Text style={styles.levelNumberText}>{unlocked ? candidate.id : '🔒'}</Text>
                  </View>
                  <View style={styles.levelCopy}>
                    <Text style={styles.levelName}>{candidate.name}</Text>
                    <Text style={styles.levelInfo}>
                      ⏱️ {candidate.seconds} s · 🎯 {candidate.target} pts · {candidate.size}×{candidate.size}
                    </Text>
                    <Text style={styles.levelInfo}>
                      {unlocked
                        ? best !== undefined
                          ? `Récord: ${best} pts`
                          : 'Sin jugar todavía'
                        : `Supera el nivel ${candidate.id - 1} para desbloquearlo`}
                    </Text>
                  </View>
                  <Text style={styles.levelStars}>{starsText(stars)}</Text>
                </LinearGradient>
              </Pressable>
            );
          })}

          <View style={styles.howTo}>
            <Text style={styles.howToTitle}>Cómo se juega</Text>
            <Text style={styles.howToText}>• Desliza una botella hacia su vecina (o toca una y luego la de al lado) para intercambiarlas.</Text>
            <Text style={styles.howToText}>• El cambio solo vale si forma una fila o columna de 3 o más del mismo color.</Text>
            <Text style={styles.howToText}>• 4 en línea → 🍭 Paleta: al combinarla limpia su fila (↔) o su columna (↕).</Text>
            <Text style={styles.howToText}>• Forma de L o T → 🍬 Bombón: explota y limpia todo a su alrededor (3×3).</Text>
            <Text style={styles.howToText}>• 5 en línea → 🌈 Gomita arcoíris: cámbiala con cualquier botella para borrar todas las de ese color.</Text>
            <Text style={styles.howToText}>• Junta dos dulces especiales para activarlos a la vez.</Text>
            <Text style={styles.howToText}>• Las cascadas multiplican los puntos (hasta x5).</Text>
            <Text style={styles.howToText}>• Llega a la meta antes de que se acabe el tiempo. 2× la meta = ⭐⭐⭐.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Partida ────────────────────────────────────────────────────────
  const progress = Math.min(score / level.target, 1);
  const timeRatio = Math.max(0, timeLeft / level.seconds);
  const lowTime = timeLeft <= 10;
  const popupStyle = {
    opacity: popupAnim.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] }),
    transform: [{ translateY: popupAnim.interpolate({ inputRange: [0, 1], outputRange: [10, -30] }) }],
  };
  const isHinted = (row: number, col: number) =>
    !!hint && hint.some((pos) => pos.row === row && pos.col === col);

  return (
    <LinearGradient colors={level.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="light-content" />
        <View style={styles.playBar}>
          <Pressable onPress={() => pauseGame()} style={({ pressed }) => [styles.pauseButton, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Pausa">
            <Text style={styles.pauseText}>⏸ Pausa</Text>
          </Pressable>
          <Text style={styles.playLevel}>
            Nivel {level.id} · {level.name}
          </Text>
        </View>

        <View style={styles.hud}>
          <View style={styles.mascot}>
            <CharacterStage characterId={characterId} size={64} emote={emote?.id} emoteKey={emote?.key} showBubble={false} />
          </View>
          <View style={styles.hudInfo}>
            <View style={styles.hudRow}>
              <Text style={styles.score}>{score}</Text>
              <Text style={styles.target}>/ {level.target} pts</Text>
              <Text style={[styles.timer, lowTime && styles.timerLow]}>⏱️ {Math.ceil(timeLeft)}s</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.scoreFill, { width: `${progress * 100}%` }]} />
            </View>
            <View style={[styles.track, styles.timeTrack]}>
              <View style={[styles.timeFill, lowTime && styles.timeFillLow, { width: `${timeRatio * 100}%` }]} />
            </View>
          </View>
        </View>

        <View style={styles.bannerSlot}>
          {banner && <Text style={styles.banner}>{banner}</Text>}
        </View>

        <View style={styles.boardArea} onLayout={onBoardAreaLayout}>
          {cell > 0 && (
            <View style={[styles.boardFrame, { width: boardPixels + 12, height: boardPixels + 12 }]}>
              <View style={{ width: boardPixels, height: boardPixels }} {...panResponder.panHandlers}>
                {/* Cuadrícula de fondo */}
                {Array.from({ length: size * size }, (_, index) => {
                  const row = Math.floor(index / size);
                  const col = index % size;
                  return (
                    <View
                      key={`bg-${index}`}
                      pointerEvents="none"
                      style={[
                        styles.slot,
                        { left: col * cell, top: row * cell, width: cell, height: cell },
                        (row + col) % 2 === 0 && styles.slotAlt,
                      ]}
                    />
                  );
                })}
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
                  {board.map((cells, row) =>
                    cells.map((bottle, col) =>
                      bottle ? (
                        <WaterBottle
                          key={bottle.id}
                          color={bottle.color}
                          special={bottle.special}
                          size={cell}
                          row={row}
                          col={col}
                          spawnOffset={spawnOffsets[bottle.id] ?? 0}
                          clearing={clearing.has(bottle.id)}
                          selected={selected?.row === row && selected?.col === col}
                          hinted={isHinted(row, col)}
                        />
                      ) : null,
                    ),
                  )}
                </View>
              </View>
              {popup && (
                <Animated.Text key={popup.key} pointerEvents="none" style={[styles.popup, popupStyle]}>
                  {popup.text}
                </Animated.Text>
              )}
            </View>
          )}
        </View>

        {phase === 'paused' && (
          <View style={styles.overlay}>
            <View style={styles.dialog}>
              <Text style={styles.dialogTitle}>Pausa ⏸</Text>
              <Text style={styles.dialogText}>El reloj está detenido.</Text>
              <Pressable onPress={resumeGame} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>▶ Continuar</Text>
              </Pressable>
              <Pressable onPress={() => startLevel(level)} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                <Text style={styles.secondaryButtonText}>↻ Reiniciar nivel</Text>
              </Pressable>
              <Pressable onPress={leaveToMenu} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                <Text style={styles.secondaryButtonText}>Salir a niveles</Text>
              </Pressable>
            </View>
          </View>
        )}

        {phase === 'result' && result && (
          <View style={styles.overlay}>
            <View style={styles.dialog}>
              <Text style={styles.dialogEmoji}>{result.stars > 0 ? '🏆' : '⏰'}</Text>
              <Text style={styles.dialogTitle}>{result.stars > 0 ? '¡Nivel superado!' : '¡Se acabó el tiempo!'}</Text>
              <Text style={styles.resultStars}>{starsText(result.stars)}</Text>
              <Text style={styles.resultScore}>{result.score} pts</Text>
              <Text style={styles.dialogText}>
                {result.stars > 0
                  ? result.newBest
                    ? '¡Nuevo récord en este nivel!'
                    : `Meta: ${level.target} pts`
                  : `Te faltaron ${level.target - result.score} pts para la meta de ${level.target}.`}
              </Text>
              {result.stars > 0 && level.id < BOTTLE_LEVELS.length && (
                <Pressable
                  onPress={() => startLevel(BOTTLE_LEVELS[level.id])}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryButtonText}>Siguiente nivel ▶</Text>
                </Pressable>
              )}
              {result.stars > 0 && level.id === BOTTLE_LEVELS.length && (
                <Text style={styles.dialogText}>🎉 ¡Completaste todos los niveles!</Text>
              )}
              <Pressable
                onPress={() => startLevel(level)}
                style={({ pressed }) => [result.stars > 0 ? styles.secondaryButton : styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={result.stars > 0 ? styles.secondaryButtonText : styles.primaryButtonText}>↻ Reintentar</Text>
              </Pressable>
              <Pressable onPress={leaveToMenu} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                <Text style={styles.secondaryButtonText}>Niveles</Text>
              </Pressable>
            </View>
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: 'transparent' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },

  // Menú
  menuContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 28 },
  hero: { borderRadius: 28, padding: 18, alignItems: 'center' },
  heroBottles: { flexDirection: 'row', marginBottom: 6 },
  heroTitle: { fontSize: 26, fontWeight: '900', color: '#FFFFFF' },
  heroText: { marginTop: 6, fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.9)', textAlign: 'center' },
  heroStats: { flexDirection: 'row', marginTop: 10 },
  heroStat: {
    marginHorizontal: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    overflow: 'hidden',
  },
  sectionTitle: { marginTop: 20, marginBottom: 10, fontSize: 18, fontWeight: '900', color: colors.textPrimary },
  levelWrap: { marginBottom: 10, borderRadius: 22 },
  levelCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 22 },
  levelNumber: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  levelNumberText: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  levelCopy: { flex: 1 },
  levelName: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
  levelInfo: { marginTop: 2, fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.92)' },
  levelStars: { marginLeft: 6, fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  howTo: { marginTop: 8, padding: 16, borderRadius: 22, backgroundColor: colors.card },
  howToTitle: { fontSize: 16, fontWeight: '900', color: colors.textPrimary, marginBottom: 6 },
  howToText: { fontSize: 13, lineHeight: 19, color: colors.textSecondary, marginTop: 2 },

  // Partida
  playBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
  pauseButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.9)' },
  pauseText: { fontSize: 13, fontWeight: '800', color: colors.textPrimary },
  playLevel: { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  hud: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 10, padding: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)' },
  mascot: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  hudInfo: { flex: 1, marginLeft: 8 },
  hudRow: { flexDirection: 'row', alignItems: 'baseline' },
  score: { fontSize: 28, fontWeight: '900', color: '#FFFFFF' },
  target: { marginLeft: 4, fontSize: 13, fontWeight: '800', color: 'rgba(255,255,255,0.85)', flex: 1 },
  timer: { fontSize: 18, fontWeight: '900', color: '#FFFFFF' },
  timerLow: { color: '#FECACA' },
  track: { marginTop: 5, height: 9, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  timeTrack: { height: 6 },
  scoreFill: { height: '100%', backgroundColor: '#FACC15' },
  timeFill: { height: '100%', backgroundColor: '#FFFFFF' },
  timeFillLow: { backgroundColor: '#F87171' },
  bannerSlot: { height: 30, alignItems: 'center', justifyContent: 'center' },
  banner: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '900',
    overflow: 'hidden',
  },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingBottom: 12 },
  boardFrame: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  slot: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 8 },
  slotAlt: { backgroundColor: 'rgba(255,255,255,0.22)' },
  clip: { overflow: 'hidden' },
  popup: {
    position: 'absolute',
    alignSelf: 'center',
    top: '42%',
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 2 },
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(11,57,84,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: { width: '100%', maxWidth: 360, padding: 22, borderRadius: 28, backgroundColor: '#FFFFFF', alignItems: 'center' },
  dialogEmoji: { fontSize: 44 },
  dialogTitle: { marginTop: 4, fontSize: 22, fontWeight: '900', color: colors.textPrimary },
  dialogText: { marginTop: 6, fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
  resultStars: { marginTop: 8, fontSize: 30 },
  resultScore: { marginTop: 4, fontSize: 34, fontWeight: '900', color: colors.primaryDark },
  primaryButton: { marginTop: 14, width: '100%', paddingVertical: 13, borderRadius: 16, backgroundColor: colors.teal, alignItems: 'center' },
  primaryButtonText: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  secondaryButton: { marginTop: 8, width: '100%', paddingVertical: 11, borderRadius: 16, backgroundColor: '#ECFEFF', alignItems: 'center' },
  secondaryButtonText: { fontSize: 15, fontWeight: '800', color: colors.tealDark },
});
