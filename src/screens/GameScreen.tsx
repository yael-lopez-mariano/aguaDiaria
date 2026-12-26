import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import InfoButton from '../components/InfoButton';
import { SoundToggle } from '../components/game/GameTopBar';
import Thermos from '../components/game/Thermos';
import WaterBottle from '../components/game/WaterBottle';
import CharacterStage from '../components/game/characters/CharacterStage';
import {
  ArcadeProgress,
  CHARACTERS,
  CharacterId,
  EMOTES,
  EmoteId,
  getCharacter,
  isCharacterUnlocked,
  RARITY_COLORS,
} from '../components/game/characters';
import { BOTTLE_LEVELS } from '../constants/bottleGame';
import { colors } from '../constants/colors';
import { getSkin, LEVELS as THERMOS_LEVELS } from '../constants/gameThemes';
import { INFO } from '../constants/info';
import { LEVELS as VILLAGE_LEVELS } from '../constants/villageGame';
import { GameSound, playGameSound, setGameSoundEnabled } from '../services/gameSounds';
import { ArcadeData, DEFAULT_ARCADE_DATA, getArcadeData, saveArcadeData } from '../storage/arcadeStorage';
import { BottleGameData, EMPTY_BOTTLE_DATA, getBottleGameData } from '../storage/bottleGameStorage';
import { EMPTY_THERMOS_DATA, getThermosGameData, ThermosGameData } from '../storage/thermosGameStorage';
import { EMPTY_VILLAGE_DATA, getVillageGameData, VillageGameData } from '../storage/villageGameStorage';
import BottleGameScreen from './BottleGameScreen';
import ThermosGameScreen from './ThermosGameScreen';
import VillageGameScreen from './VillageGameScreen';

type ArcadeView = 'hub' | 'thermos' | 'village' | 'bottles';

const EMOTE_SOUNDS: Record<EmoteId, GameSound> = {
  dance: 'dance',
  spin: 'spin',
  jump: 'jump',
  wave: 'wave',
  party: 'levelup',
};

/**
 * Pestaña "Jugar": la Zona de juegos.
 *
 * Muestra al personaje equipado (con emotes para bailar), las tarjetas de
 * los tres juegos con su avance y la colección de personajes. Al elegir un
 * juego lo abre dentro de la misma pestaña, con un botón para volver.
 */
export default function GameScreen() {
  const [view, setView] = useState<ArcadeView>('hub');
  const [arcade, setArcade] = useState<ArcadeData>(DEFAULT_ARCADE_DATA);
  const [thermos, setThermos] = useState<ThermosGameData>(EMPTY_THERMOS_DATA);
  const [village, setVillage] = useState<VillageGameData>(EMPTY_VILLAGE_DATA);
  const [bottles, setBottles] = useState<BottleGameData>(EMPTY_BOTTLE_DATA);
  const [loaded, setLoaded] = useState(false);
  const [emote, setEmote] = useState<{ id: EmoteId; key: number } | null>(null);
  const [newCharacters, setNewCharacters] = useState<CharacterId[]>([]);

  const refresh = useCallback(async () => {
    const [a, t, v, b] = await Promise.all([
      getArcadeData(),
      getThermosGameData(),
      getVillageGameData(),
      getBottleGameData(),
    ]);
    setGameSoundEnabled(a.soundEnabled);
    setArcade(a);
    setThermos(t);
    setVillage(v);
    setBottles(b);
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const progress: ArcadeProgress = useMemo(
    () => ({
      thermosTotalStars: thermos.totalStars,
      thermosLevelStars: thermos.levelStars,
      villageCompletedLevels: village.completedLevels.length,
    }),
    [thermos, village],
  );

  // Personajes recién desbloqueados: se celebran una sola vez al volver a la Zona de juegos.
  useEffect(() => {
    if (!loaded || view !== 'hub') return;
    const unlocked = CHARACTERS.filter((c) => isCharacterUnlocked(c, progress)).map((c) => c.id);
    const fresh = unlocked.filter((id) => !arcade.seenCharacters.includes(id));
    if (fresh.length === 0) return;
    setNewCharacters((current) => [...new Set([...current, ...fresh])]);
    playGameSound('unlock');
    saveArcadeData({ seenCharacters: [...new Set([...arcade.seenCharacters, ...fresh])] }).then(setArcade);
  }, [loaded, view, progress, arcade.seenCharacters]);

  const equipped = getCharacter(arcade.equippedCharacter);
  // Si el personaje guardado ya no está desbloqueado (p. ej. tras borrar datos), usamos el inicial.
  const equippedCharacter = isCharacterUnlocked(equipped, progress) ? equipped : CHARACTERS[0];

  const toggleSound = useCallback(() => {
    const next = !arcade.soundEnabled;
    setGameSoundEnabled(next);
    if (next) playGameSound('tap');
    setArcade((current) => ({ ...current, soundEnabled: next }));
    saveArcadeData({ soundEnabled: next });
  }, [arcade.soundEnabled]);

  const playEmote = (id: EmoteId) => {
    playGameSound(EMOTE_SOUNDS[id]);
    setEmote({ id, key: Date.now() });
  };

  const equipCharacter = (id: CharacterId) => {
    playGameSound('tap');
    setArcade((current) => ({ ...current, equippedCharacter: id }));
    setNewCharacters((current) => current.filter((candidate) => candidate !== id));
    saveArcadeData({ equippedCharacter: id });
    setEmote({ id: 'party', key: Date.now() });
  };

  const openGame = (game: Exclude<ArcadeView, 'hub'>) => {
    playGameSound('tap');
    setView(game);
  };

  const backToHub = useCallback(() => {
    setView('hub');
    refresh();
  }, [refresh]);

  if (view === 'thermos') {
    return (
      <ThermosGameScreen
        onBack={backToHub}
        characterId={equippedCharacter.id}
        soundEnabled={arcade.soundEnabled}
        onToggleSound={toggleSound}
      />
    );
  }
  if (view === 'bottles') {
    return (
      <BottleGameScreen
        onBack={backToHub}
        characterId={equippedCharacter.id}
        soundEnabled={arcade.soundEnabled}
        onToggleSound={toggleSound}
      />
    );
  }
  if (view === 'village') {
    return <VillageGameScreen onBack={backToHub} soundEnabled={arcade.soundEnabled} onToggleSound={toggleSound} />;
  }

  const unlockedCount = CHARACTERS.filter((c) => isCharacterUnlocked(c, progress)).length;
  const thermosMaxLevel = THERMOS_LEVELS.filter(
    (level) => level.id === 1 || (thermos.levelStars[level.id - 1] ?? 0) >= 10,
  ).length;
  const bottleStars = BOTTLE_LEVELS.reduce((sum, level) => sum + (bottles.levelStars[level.id] ?? 0), 0);
  const bottleLevelsPassed = BOTTLE_LEVELS.filter((level) => (bottles.levelStars[level.id] ?? 0) > 0).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Zona de juegos 🕹️</Text>
            <InfoButton info={INFO.arcade} />
          </View>
          <SoundToggle soundEnabled={arcade.soundEnabled} onToggleSound={toggleSound} />
        </View>

        {/* ── Escenario del personaje ─────────────────────────────── */}
        <LinearGradient colors={equippedCharacter.stage} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.stage}>
          <View style={styles.spotlight} />
          <View style={styles.stageRow}>
            <CharacterStage characterId={equippedCharacter.id} size={150} emote={emote?.id} emoteKey={emote?.key} />
            <View style={styles.stageInfo}>
              <Text style={[styles.rarity, { backgroundColor: RARITY_COLORS[equippedCharacter.rarity].bg, color: RARITY_COLORS[equippedCharacter.rarity].text }]}>
                {equippedCharacter.rarity.toUpperCase()}
              </Text>
              <Text style={styles.stageName}>{equippedCharacter.name}</Text>
              <Text style={styles.stageDescription}>{equippedCharacter.description}</Text>
            </View>
          </View>
          <Text style={styles.emoteTitle}>Emotes</Text>
          <View style={styles.emoteRow}>
            {EMOTES.map((candidate) => (
              <Pressable
                key={candidate.id}
                onPress={() => playEmote(candidate.id)}
                accessibilityRole="button"
                accessibilityLabel={`Emote ${candidate.label}`}
                style={({ pressed }) => [styles.emoteButton, pressed && styles.emotePressed]}
              >
                <Text style={styles.emoteEmoji}>{candidate.emoji}</Text>
                <Text style={styles.emoteLabel}>{candidate.label}</Text>
              </Pressable>
            ))}
          </View>
        </LinearGradient>

        {/* ── Juegos ──────────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Elige un juego</Text>

        <Pressable onPress={() => openGame('thermos')} style={({ pressed }) => [styles.gameCardWrap, pressed && styles.pressed]}>
          <LinearGradient colors={['#0B3954', '#1565C0', '#1E96D8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gameCard}>
            <View style={styles.gameThermos}>
              <Thermos skin={getSkin(thermos.selectedSkin)} fill={0.65} />
            </View>
            <View style={styles.gameCopy}>
              <Text style={styles.gameTitle}>Llena el termo</Text>
              <Text style={styles.gameSubtitle}>Atrapa gotas, esquiva bombas y gana estrellas.</Text>
              <View style={styles.gameStats}>
                <Text style={styles.gameStat}>⭐ {thermos.totalStars}</Text>
                <Text style={styles.gameStat}>🏆 {thermos.bestScore}</Text>
                <Text style={styles.gameStat}>🗺️ {thermosMaxLevel}/{THERMOS_LEVELS.length}</Text>
              </View>
            </View>
            <Text style={styles.playArrow}>▶</Text>
          </LinearGradient>
        </Pressable>

        <Pressable onPress={() => openGame('village')} style={({ pressed }) => [styles.gameCardWrap, pressed && styles.pressed]}>
          <LinearGradient colors={['#065F46', '#0D9488', '#5EEAD4']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gameCard}>
            <Text style={styles.gameEmoji}>🏘️</Text>
            <View style={styles.gameCopy}>
              <Text style={styles.gameTitle}>El pueblo sin agua</Text>
              <Text style={styles.gameSubtitle}>Gira tuberías y lleva agua a todas las casas.</Text>
              <View style={styles.gameStats}>
                <Text style={styles.gameStat}>✅ {village.completedLevels.length}/{VILLAGE_LEVELS.length}</Text>
                <Text style={styles.gameStat}>💧 {village.unlockedAvatars.length}/5 avatares</Text>
              </View>
            </View>
            <Text style={styles.playArrow}>▶</Text>
          </LinearGradient>
        </Pressable>

        <Pressable onPress={() => openGame('bottles')} style={({ pressed }) => [styles.gameCardWrap, pressed && styles.pressed]}>
          <LinearGradient colors={['#1E1B4B', '#4338CA', '#38BDF8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gameCard}>
            <View style={styles.gameBottles}>
              <WaterBottle color={1} special="lollipopRow" size={56} row={0} col={0} spawnOffset={0} clearing={false} selected={false} hinted={false} />
            </View>
            <View style={styles.gameCopy}>
              <Text style={styles.gameTitle}>Botellas brillantes</Text>
              <Text style={styles.gameSubtitle}>Junta 3 del mismo color y crea dulces especiales contra reloj.</Text>
              <View style={styles.gameStats}>
                <Text style={styles.gameStat}>✅ {bottleLevelsPassed}/{BOTTLE_LEVELS.length}</Text>
                <Text style={styles.gameStat}>⭐ {bottleStars}/{BOTTLE_LEVELS.length * 3}</Text>
              </View>
            </View>
            <Text style={styles.playArrow}>▶</Text>
          </LinearGradient>
        </Pressable>

        {/* ── Colección de personajes ─────────────────────────────── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>Personajes 🎭</Text>
              <Text style={styles.cardHint}>Desbloquéalos jugando a los dos juegos</Text>
            </View>
            <Text style={styles.badge}>{unlockedCount}/{CHARACTERS.length}</Text>
          </View>
          <View style={styles.characterGrid}>
            {CHARACTERS.map((character) => {
              const unlocked = isCharacterUnlocked(character, progress);
              const isEquipped = character.id === equippedCharacter.id;
              const isNew = newCharacters.includes(character.id);
              const { current, target } = character.progress(progress);
              const rarity = RARITY_COLORS[character.rarity];
              return (
                <Pressable
                  key={character.id}
                  disabled={!unlocked}
                  onPress={() => equipCharacter(character.id)}
                  style={({ pressed }) => [styles.characterCard, isEquipped && styles.characterCardEquipped, pressed && styles.pressed]}
                >
                  <LinearGradient colors={character.stage} style={styles.characterPreview}>
                    <View style={!unlocked && styles.locked}>
                      <CharacterStage characterId={character.id} size={78} idle={unlocked} showBubble={false} />
                    </View>
                    {!unlocked && <Text style={styles.lockIcon}>🔒</Text>}
                    {isNew && <Text style={styles.newBadge}>¡NUEVO!</Text>}
                  </LinearGradient>
                  <Text style={styles.characterName} numberOfLines={1}>{character.name}</Text>
                  <Text style={[styles.rarityChip, { backgroundColor: rarity.bg, color: rarity.text }]}>{character.rarity}</Text>
                  {unlocked ? (
                    <Text style={[styles.characterStatus, isEquipped && styles.characterStatusEquipped]}>
                      {isEquipped ? '✓ En uso' : 'Tocar para usar'}
                    </Text>
                  ) : (
                    <>
                      <Text style={styles.unlockText}>{character.unlockText}</Text>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${Math.min(current / target, 1) * 100}%` }]} />
                      </View>
                      <Text style={styles.progressText}>{Math.min(current, target)}/{target}</Text>
                    </>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: 'transparent' },
  content: { paddingHorizontal: 16, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingBottom: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  title: { fontSize: 24, fontWeight: '900', color: colors.primaryDark },
  stage: { borderRadius: 28, padding: 16, overflow: 'hidden' },
  spotlight: {
    position: 'absolute',
    top: -60,
    left: -40,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  stageRow: { flexDirection: 'row', alignItems: 'center' },
  stageInfo: { flex: 1, marginLeft: 10 },
  rarity: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, fontSize: 10, fontWeight: '900', letterSpacing: 1, overflow: 'hidden' },
  stageName: { marginTop: 6, fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  stageDescription: { marginTop: 4, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.85)' },
  emoteTitle: { marginTop: 10, fontSize: 12, fontWeight: '900', letterSpacing: 1, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' },
  emoteRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  emoteButton: {
    width: '18.5%',
    minHeight: 58,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emotePressed: { transform: [{ scale: 0.92 }], backgroundColor: 'rgba(255,255,255,0.3)' },
  emoteEmoji: { fontSize: 22 },
  emoteLabel: { marginTop: 2, fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  sectionTitle: { marginTop: 20, marginBottom: 10, fontSize: 18, fontWeight: '900', color: colors.textPrimary },
  gameCardWrap: { marginBottom: 12, borderRadius: 24, shadowColor: '#0B3954', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 5 },
  gameCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 24, minHeight: 110 },
  gameEmoji: { fontSize: 44, marginRight: 12 },
  gameBottles: { width: 56, height: 56, marginRight: 12 },
  gameThermos: { width: 56, height: 80, marginRight: 14, alignItems: 'center', justifyContent: 'center', transform: [{ scale: 0.8 }] },
  gameCopy: { flex: 1 },
  gameTitle: { fontSize: 19, fontWeight: '900', color: '#FFFFFF' },
  gameSubtitle: { marginTop: 3, fontSize: 13, color: 'rgba(255,255,255,0.88)' },
  gameStats: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  gameStat: {
    marginRight: 6,
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    overflow: 'hidden',
  },
  playArrow: { marginLeft: 8, fontSize: 26, color: '#FFFFFF' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  card: {
    marginTop: 8,
    padding: 16,
    borderRadius: 24,
    backgroundColor: colors.card,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  cardTitle: { fontSize: 18, fontWeight: '900', color: colors.textPrimary },
  cardHint: { marginTop: 2, fontSize: 12, color: colors.textSecondary },
  badge: { paddingVertical: 5, paddingHorizontal: 9, borderRadius: 10, backgroundColor: '#CCFBF1', color: colors.tealDark, fontSize: 12, fontWeight: '900', overflow: 'hidden' },
  characterGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  characterCard: {
    width: '48.5%',
    marginBottom: 10,
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: '#F8FFFE',
    alignItems: 'center',
  },
  characterCardEquipped: { borderColor: colors.teal, backgroundColor: '#E6FFFA' },
  characterPreview: { width: '100%', height: 100, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  locked: { opacity: 0.25 },
  lockIcon: { position: 'absolute', fontSize: 28 },
  newBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#FACC15',
    color: '#422006',
    fontSize: 10,
    fontWeight: '900',
    overflow: 'hidden',
  },
  characterName: { marginTop: 6, fontSize: 14, fontWeight: '900', color: colors.textPrimary },
  rarityChip: { marginTop: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, fontSize: 10, fontWeight: '900', overflow: 'hidden' },
  characterStatus: { marginTop: 6, fontSize: 11, fontWeight: '800', color: colors.textSecondary },
  characterStatusEquipped: { color: colors.tealDark },
  unlockText: { marginTop: 5, fontSize: 10, lineHeight: 13, color: colors.textSecondary, textAlign: 'center' },
  progressTrack: { marginTop: 5, width: '90%', height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.teal },
  progressText: { marginTop: 2, fontSize: 10, fontWeight: '800', color: colors.textSecondary },
});
