import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import GameTopBar from '../components/game/GameTopBar';
import VillageTile from '../components/game/VillageTile';
import WaterAvatar, { getAvatarDefinition, VILLAGE_AVATARS } from '../components/game/WaterAvatar';
import { colors } from '../constants/colors';
import {
  analyzeBoard,
  getMoveStars,
  hasVerifiedSolution,
  isRotatable,
  LEVELS,
  VillageLevel,
} from '../constants/villageGame';
import { playGameSound } from '../services/gameSounds';
import {
  EMPTY_VILLAGE_DATA,
  getVillageGameData,
  saveLevelCompletion,
  saveVillageSelection,
  VillageGameData,
} from '../storage/villageGameStorage';

type GameData = VillageGameData;

type GameStatus = 'ready' | 'won';

function formatLevelNumber(level: VillageLevel) {
  return `Nivel ${level.id}`;
}

interface VillageGameScreenProps {
  onBack: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

function starsText(stars: number) {
  return '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
}

export default function VillageGameScreen({ onBack, soundEnabled, onToggleSound }: VillageGameScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [gameData, setGameData] = useState<GameData>(EMPTY_VILLAGE_DATA);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [rotations, setRotations] = useState<number[]>(() => LEVELS[0].tiles.map((tile) => tile.initialRotation));
  const [moveCount, setMoveCount] = useState(0);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [focusedTile, setFocusedTile] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [rewardIsNew, setRewardIsNew] = useState(false);
  const completionSaved = useRef<number | null>(null);
  const flowPulse = useRef(new Animated.Value(0)).current;

  const level = LEVELS.find((candidate) => candidate.id === selectedLevel) ?? LEVELS[0];
  const boardSize = Math.min(560, Math.max(280, windowWidth - 28));
  const analysis = useMemo(() => analyzeBoard(level, rotations), [level, rotations]);
  const avatar = getAvatarDefinition(gameData.equippedAvatar);
  const rewardAvatar = VILLAGE_AVATARS[level.id - 1];
  const flowOpacity = flowPulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.08, 0.36, 0.08] });

  useEffect(() => {
    getVillageGameData().then((stored) => {
      setGameData(stored);
      setSelectedLevel(stored.selectedLevel);
      setIsLoading(false);
    });
  }, []);

  useEffect(() => {
    setRotations(level.tiles.map((tile) => tile.initialRotation));
    setMoveCount(0);
    setStatus('ready');
    setFocusedTile(null);
    completionSaved.current = null;
  }, [level]);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(flowPulse, { toValue: 1, duration: 1150, useNativeDriver: true }),
        Animated.timing(flowPulse, { toValue: 0, duration: 1150, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [flowPulse]);

  const rotateTile = useCallback(
    (index: number) => {
      const candidate = level.tiles[index];
      if (!candidate || !isRotatable(candidate.kind) || status === 'won') return;

      const nextRotations = rotations.map((rotation, candidateIndex) =>
        candidateIndex === index ? (rotation + 1) % 4 : rotation,
      );
      setRotations(nextRotations);
      const moves = moveCount + 1;
      setMoveCount(moves);

      const nextAnalysis = analyzeBoard(level, nextRotations);
      const connectedBefore = analysis.connected.filter(Boolean).length;
      const connectedAfter = nextAnalysis.connected.filter(Boolean).length;

      if (nextAnalysis.isComplete) {
        setStatus('won');
        playGameSound('win');
        const isNewReward = !gameData.unlockedAvatars.includes(VILLAGE_AVATARS[level.id - 1].id);
        setRewardIsNew(isNewReward);
        if (isNewReward) setTimeout(() => playGameSound('unlock'), 1300);
        if (completionSaved.current !== level.id) {
          completionSaved.current = level.id;
          saveLevelCompletion(level.id, moves).then(setGameData);
        }
      } else if (connectedAfter > connectedBefore) {
        // El agua avanzó por una tubería nueva.
        playGameSound('flow');
      } else {
        playGameSound('rotate');
      }
    },
    [level, rotations, status, moveCount, analysis, gameData.unlockedAvatars],
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.key === 'Enter' || event.key === ' ') && focusedTile !== null) {
        event.preventDefault();
        rotateTile(focusedTile);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusedTile, rotateTile]);

  const resetBoard = useCallback(() => {
    playGameSound('tap');
    setRotations(level.tiles.map((tile) => tile.initialRotation));
    setMoveCount(0);
    setStatus('ready');
    setFocusedTile(null);
    completionSaved.current = null;
  }, [level]);

  const changeLevel = useCallback((levelId: number) => {
    playGameSound('tap');
    setSelectedLevel(levelId);
    setStatus('ready');
    setMoveCount(0);
    saveVillageSelection({ selectedLevel: levelId });
  }, []);

  const selectLevel = useCallback(
    (levelId: number) => {
      const unlocked = levelId === 1 || gameData.completedLevels.includes(levelId - 1);
      if (unlocked) changeLevel(levelId);
    },
    [changeLevel, gameData.completedLevels],
  );

  const equipAvatar = useCallback(
    (avatarId: GameData['equippedAvatar']) => {
      if (!gameData.unlockedAvatars.includes(avatarId) && avatarId !== rewardAvatar.id) return;
      playGameSound('tap');
      const updated = { ...gameData, equippedAvatar: avatarId, unlockedAvatars: [...new Set([...gameData.unlockedAvatars, avatarId])] };
      setGameData(updated);
      saveVillageSelection({ equippedAvatar: avatarId });
    },
    [gameData, rewardAvatar.id],
  );

  const nextLevel = () => changeLevel(level.id < LEVELS.length ? level.id + 1 : 1);

  const boardIsVerified = hasVerifiedSolution(level);
  const isLastLevel = level.id === LEVELS.length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <GameTopBar onBack={onBack} soundEnabled={soundEnabled} onToggleSound={onToggleSound} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>MINIJUEGO DE AGUA</Text>
            <Text style={styles.title}>El pueblo sin agua 💧</Text>
            <Text style={styles.subtitle}>Gira las tuberías, cierra las fugas y ayuda a las casas.</Text>
          </View>
          <View style={styles.avatarHeader}>
            <WaterAvatar avatarId={avatar.id} size={48} celebrating={analysis.isComplete} />
            <Text style={styles.avatarHeaderName}>{avatar.name}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statChip}><Text style={styles.statValue}>{formatLevelNumber(level)}</Text><Text style={styles.statLabel}>{level.name}</Text></View>
          <View style={styles.statChip}><Text style={styles.statValue}>{moveCount}</Text><Text style={styles.statLabel}>movimientos</Text></View>
          <View style={styles.statChip}><Text style={styles.statValue}>{analysis.housesConnected}/{analysis.houseCount}</Text><Text style={styles.statLabel}>casas con agua</Text></View>
          <View style={styles.statChip}><Text style={[styles.statValue, analysis.leaks.length > 0 && styles.warningText]}>{analysis.leaks.length}</Text><Text style={styles.statLabel}>fugas</Text></View>
        </View>

        <View style={styles.boardCard}>
          <View style={styles.boardCardHeader}>
            <View>
              <Text style={styles.cardTitle}>{level.name}</Text>
              <Text style={styles.cardHint}>{level.subtitle}</Text>
            </View>
            <Pressable onPress={resetBoard} style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}>
              <Text style={styles.resetButtonText}>↻ Reiniciar</Text>
            </Pressable>
          </View>

          <View style={styles.boardRegion}>
            <View
              style={[
                styles.board,
                {
                  width: boardSize,
                  height: boardSize,
                  backgroundColor: level.ground,
                  borderColor: level.accent,
                },
              ]}
            >
              {level.tiles.map((tile, index) => {
                const leakDirections = analysis.leaks.filter((leak) => leak.index === index).map((leak) => leak.direction);
                return (
                  <View key={`${level.id}-${index}`} style={[styles.tileBox, { width: `${100 / level.gridSize}%`, height: `${100 / level.gridSize}%` }]}>
                    <VillageTile
                      tile={tile}
                      rotation={rotations[index] ?? tile.initialRotation}
                      connected={analysis.connected[index]}
                      connectedPorts={analysis.connectedPorts[index]}
                      leakDirections={leakDirections}
                      flowOpacity={flowOpacity}
                      onPress={() => {
                        setFocusedTile(index);
                        rotateTile(index);
                      }}
                      onFocus={() => setFocusedTile(index)}
                    />
                  </View>
                );
              })}
            </View>

            {status === 'won' && (
              <View style={styles.victoryOverlay}>
                <View style={styles.victoryCard}>
                  <Text style={styles.victoryEmoji}>🎉</Text>
                  <Text style={styles.victoryTitle}>¡Pueblo conectado!</Text>
                  <Text style={styles.victoryStars}>{starsText(getMoveStars(level, moveCount))}</Text>
                  <Text style={styles.victoryMessage}>
                    {level.name} completado en {moveCount} movimientos (mínimo posible: {level.parMoves}).
                  </Text>
                  <WaterAvatar avatarId={rewardAvatar.id} size={76} celebrating />
                  <Text style={styles.rewardTitle}>
                    {rewardIsNew ? `¡Desbloqueaste a ${rewardAvatar.name}!` : `${rewardAvatar.name} ya es tuyo`}
                  </Text>
                  <Text style={styles.rewardDetail}>{rewardAvatar.detail}</Text>
                  <View style={styles.victoryButtons}>
                    <Pressable onPress={() => equipAvatar(rewardAvatar.id)} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                      <Text style={styles.primaryButtonText}>{gameData.equippedAvatar === rewardAvatar.id ? '✓ Avatar en uso' : 'Usar avatar'}</Text>
                    </Pressable>
                    <Pressable onPress={nextLevel} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                      <Text style={styles.secondaryButtonText}>{isLastLevel ? '↺ Volver al nivel 1' : 'Siguiente nivel →'}</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            )}
          </View>

          <View style={styles.boardFooter}>
            <Text style={styles.flowText}>{analysis.isComplete ? '¡El agua llegó a todo el pueblo!' : 'El agua avanza solo por conexiones que coinciden.'}</Text>
            <Text style={styles.keyboardHint}>{Platform.OS === 'web' ? 'En escritorio: enfoca una tubería y usa Enter o Espacio.' : 'Toca una tubería para girarla 90°.'}</Text>
          </View>
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#168DDB' }]} /><Text style={styles.legendText}>Agua conectada</Text></View>
          <View style={styles.legendItem}><Text style={styles.legendLeak}>💦</Text><Text style={styles.legendText}>Fuga por cerrar</Text></View>
          <View style={styles.legendItem}><Text style={styles.legendRock}>🪨</Text><Text style={styles.legendText}>Obstáculo</Text></View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View><Text style={styles.sectionTitle}>Niveles</Text><Text style={styles.sectionSubtitle}>Completa uno para abrir el siguiente.</Text></View>
            <Text style={styles.progressBadge}>{gameData.completedLevels.length}/{LEVELS.length}</Text>
          </View>
          <View style={styles.levelGrid}>
            {LEVELS.map((candidate) => {
              const unlocked = candidate.id === 1 || gameData.completedLevels.includes(candidate.id - 1);
              const completed = gameData.completedLevels.includes(candidate.id);
              const selected = candidate.id === level.id;
              return (
                <Pressable
                  key={candidate.id}
                  disabled={!unlocked}
                  onPress={() => selectLevel(candidate.id)}
                  style={({ pressed }) => [styles.levelCard, { borderColor: selected ? candidate.accent : colors.border }, pressed && styles.pressed, !unlocked && styles.levelCardLocked]}
                >
                  <View style={[styles.levelNumber, { backgroundColor: unlocked ? candidate.accent : '#94A3B8' }]}><Text style={styles.levelNumberText}>{candidate.id}</Text></View>
                  <View style={styles.levelCardCopy}><Text style={styles.levelCardName} numberOfLines={1}>{candidate.name}</Text><Text style={styles.levelCardStatus}>{completed ? `✓ ${starsText(getMoveStars(candidate, gameData.bestMoves[candidate.id] ?? Infinity))}` : unlocked ? 'Jugar' : '🔒 Bloqueado'}</Text></View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View><Text style={styles.sectionTitle}>Mis avatares</Text><Text style={styles.sectionSubtitle}>Equipa a tus amigos del agua.</Text></View>
            <Text style={styles.progressBadge}>{gameData.unlockedAvatars.length}/{VILLAGE_AVATARS.length}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatarList}>
            {VILLAGE_AVATARS.map((candidate) => {
              const unlocked = gameData.unlockedAvatars.includes(candidate.id);
              const equipped = gameData.equippedAvatar === candidate.id;
              return (
                <Pressable
                  key={candidate.id}
                  disabled={!unlocked}
                  onPress={() => equipAvatar(candidate.id)}
                  style={({ pressed }) => [styles.avatarCard, equipped && styles.avatarCardSelected, pressed && styles.pressed, !unlocked && styles.avatarCardLocked]}
                >
                  <WaterAvatar avatarId={candidate.id} size={52} />
                  <Text style={styles.avatarName}>{candidate.name}</Text>
                  <Text style={[styles.avatarStatus, equipped && styles.avatarStatusSelected]}>{equipped ? '✓ En uso' : unlocked ? 'Usar avatar' : `🔒 ${candidate.unlockText}`}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {!isLoading && !boardIsVerified && <Text style={styles.devNote}>Este tablero está en revisión.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: 'transparent' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 14, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, paddingBottom: 12 },
  headerCopy: { flex: 1, paddingRight: 10 },
  eyebrow: { color: colors.tealDark, fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  title: { marginTop: 3, color: colors.primaryDark, fontSize: 25, fontWeight: '900' },
  subtitle: { marginTop: 4, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  avatarHeader: { alignItems: 'center', minWidth: 64 },
  avatarHeaderName: { marginTop: 2, color: colors.textPrimary, fontSize: 11, fontWeight: '800' },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 12 },
  statChip: { width: '24%', minHeight: 58, paddingVertical: 7, paddingHorizontal: 4, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.84)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  statValue: { color: colors.primaryDark, fontSize: 15, fontWeight: '900', textAlign: 'center' },
  statLabel: { marginTop: 2, color: colors.textSecondary, fontSize: 9, fontWeight: '700', textAlign: 'center' },
  warningText: { color: '#D97706' },
  boardCard: { padding: 12, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.88)', borderWidth: 1, borderColor: colors.border, alignItems: 'center', shadowColor: '#0B3954', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 },
  boardCardHeader: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  cardTitle: { color: colors.textPrimary, fontSize: 17, fontWeight: '900' },
  cardHint: { marginTop: 2, color: colors.textSecondary, fontSize: 12 },
  resetButton: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, backgroundColor: '#E0F2FE' },
  resetButtonText: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' },
  boardRegion: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  board: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 4, borderRadius: 18, overflow: 'hidden' },
  tileBox: { aspectRatio: 1 },
  victoryOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 14, backgroundColor: 'rgba(11, 57, 84, 0.68)' },
  victoryCard: { width: '92%', maxWidth: 330, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', shadowColor: '#082F49', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
  victoryEmoji: { fontSize: 26 },
  victoryTitle: { marginTop: 2, color: colors.primaryDark, fontSize: 19, fontWeight: '900', textAlign: 'center' },
  victoryStars: { marginTop: 2, fontSize: 22, letterSpacing: 2, color: '#F59E0B' },
  victoryMessage: { marginTop: 3, color: colors.textSecondary, fontSize: 11, textAlign: 'center' },
  rewardTitle: { marginTop: 3, color: colors.textPrimary, fontSize: 14, fontWeight: '900' },
  rewardDetail: { marginTop: 2, color: colors.textSecondary, fontSize: 11, textAlign: 'center' },
  victoryButtons: { width: '100%', marginTop: 10 },
  primaryButton: { paddingVertical: 10, borderRadius: 13, backgroundColor: colors.teal, alignItems: 'center' },
  primaryButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  secondaryButton: { marginTop: 7, paddingVertical: 9, borderRadius: 13, backgroundColor: '#E0F2FE', alignItems: 'center' },
  secondaryButtonText: { color: colors.primaryDark, fontSize: 13, fontWeight: '900' },
  boardFooter: { width: '100%', marginTop: 10, alignItems: 'center' },
  flowText: { color: colors.tealDark, fontSize: 12, fontWeight: '900', textAlign: 'center' },
  keyboardHint: { marginTop: 3, color: colors.textSecondary, fontSize: 10, textAlign: 'center' },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 9, marginBottom: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 7, marginVertical: 2 },
  legendDot: { width: 10, height: 10, marginRight: 4, borderRadius: 5 },
  legendLeak: { marginRight: 3, fontSize: 12 },
  legendRock: { marginRight: 3, fontSize: 12 },
  legendText: { color: colors.textSecondary, fontSize: 10, fontWeight: '700' },
  card: { marginTop: 12, padding: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: colors.border },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { color: colors.textPrimary, fontSize: 17, fontWeight: '900' },
  sectionSubtitle: { marginTop: 2, color: colors.textSecondary, fontSize: 11 },
  progressBadge: { paddingVertical: 5, paddingHorizontal: 8, borderRadius: 10, color: colors.tealDark, backgroundColor: '#CCFBF1', fontSize: 11, fontWeight: '900' },
  levelGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  levelCard: { width: '48.5%', minHeight: 58, marginBottom: 8, padding: 8, flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderRadius: 15, backgroundColor: '#F8FFFE' },
  levelCardLocked: { opacity: 0.58 },
  levelNumber: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  levelNumberText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  levelCardCopy: { flex: 1, marginLeft: 8 },
  levelCardName: { color: colors.textPrimary, fontSize: 11, fontWeight: '900' },
  levelCardStatus: { marginTop: 2, color: colors.textSecondary, fontSize: 10, fontWeight: '700' },
  avatarList: { paddingVertical: 2, paddingRight: 4 },
  avatarCard: { width: 104, minHeight: 125, marginRight: 9, paddingVertical: 9, paddingHorizontal: 5, borderWidth: 2, borderColor: colors.border, borderRadius: 16, backgroundColor: '#F8FFFE', alignItems: 'center', justifyContent: 'center' },
  avatarCardSelected: { borderColor: colors.teal, backgroundColor: '#CCFBF1' },
  avatarCardLocked: { opacity: 0.48 },
  avatarName: { marginTop: 4, color: colors.textPrimary, fontSize: 12, fontWeight: '900' },
  avatarStatus: { marginTop: 3, color: colors.textSecondary, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  avatarStatusSelected: { color: colors.tealDark },
  pressed: { opacity: 0.76 },
  devNote: { marginTop: 8, color: '#B45309', fontSize: 10, textAlign: 'center' },
});
