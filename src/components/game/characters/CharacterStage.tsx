import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { EMOTES, getCharacter } from './index';
import { CHARACTER_CANVAS, CharacterId, EmoteId } from './types';

interface CharacterStageProps {
  characterId: CharacterId;
  size: number;
  /** Emote a reproducir; cambia `emoteKey` para repetir el mismo emote. */
  emote?: EmoteId | null;
  emoteKey?: number;
  /** Sin emote, flota suavemente; con `idle={false}` se queda quieto. */
  idle?: boolean;
  /** Muestra el emoji del emote en una burbuja sobre la cabeza. */
  showBubble?: boolean;
}

const CONFETTI = ['🎉', '✨', '🎊', '💧', '⭐', '✨'];

/**
 * Escenario de un personaje: lo escala al tamaño pedido, le da un suave
 * flotar de reposo y ejecuta los emotes (bailar, girar, saltar, saludar
 * y fiesta) con squash & stretch para que se sientan con "peso".
 */
function CharacterStage({
  characterId,
  size,
  emote = null,
  emoteKey = 0,
  idle = true,
  showBubble = true,
}: CharacterStageProps) {
  const character = getCharacter(characterId);
  const Character = character.Component;
  const float = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const activeEmote = useRef<EmoteId | null>(null);
  const [, forceRender] = React.useState(0);

  useEffect(() => {
    if (!idle) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float, idle]);

  useEffect(() => {
    if (!emote) return;
    const definition = EMOTES.find((candidate) => candidate.id === emote);
    if (!definition) return;
    activeEmote.current = emote;
    forceRender((n) => n + 1);
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: definition.durationMs,
      easing: emote === 'spin' ? Easing.inOut(Easing.cubic) : Easing.linear,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) {
        activeEmote.current = null;
        progress.setValue(0);
        forceRender((n) => n + 1);
      }
    });
    return () => animation.stop();
  }, [emote, emoteKey, progress]);

  const current = activeEmote.current;
  const floatY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.04] });

  // Cada emote define su coreografía como interpolaciones del mismo progreso 0 → 1.
  let translateX: Animated.AnimatedInterpolation<number> | number = 0;
  let translateY: Animated.AnimatedInterpolation<number> | number = 0;
  let rotate: Animated.AnimatedInterpolation<string> | string = '0deg';
  let scaleX: Animated.AnimatedInterpolation<number> | number = 1;
  let scaleY: Animated.AnimatedInterpolation<number> | number = 1;
  const k = size / CHARACTER_CANVAS;

  if (current === 'dance') {
    const steps = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
    translateX = progress.interpolate({ inputRange: steps, outputRange: [0, -12, 0, 12, 0, -12, 0, 12, 0].map((v) => v * k) });
    translateY = progress.interpolate({ inputRange: steps, outputRange: [0, -8, 0, -8, 0, -8, 0, -8, 0].map((v) => v * k) });
    rotate = progress.interpolate({ inputRange: steps, outputRange: ['0deg', '-14deg', '0deg', '14deg', '0deg', '-14deg', '0deg', '14deg', '0deg'] });
    scaleY = progress.interpolate({ inputRange: steps, outputRange: [1, 1.06, 0.92, 1.06, 0.92, 1.06, 0.92, 1.06, 1] });
  } else if (current === 'spin') {
    rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
    scaleX = progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.85, 1] });
    scaleY = progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.1, 1] });
  } else if (current === 'jump') {
    const steps = [0, 0.15, 0.5, 0.82, 0.92, 1];
    translateY = progress.interpolate({ inputRange: steps, outputRange: [0, 4, -45, 0, 2, 0].map((v) => v * k) });
    scaleY = progress.interpolate({ inputRange: steps, outputRange: [1, 0.75, 1.15, 0.8, 1.05, 1] });
    scaleX = progress.interpolate({ inputRange: steps, outputRange: [1, 1.2, 0.9, 1.2, 0.97, 1] });
  } else if (current === 'wave') {
    const steps = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1];
    rotate = progress.interpolate({ inputRange: steps, outputRange: ['0deg', '-10deg', '10deg', '-10deg', '10deg', '-5deg', '0deg'] });
    translateY = progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -4 * k, 0] });
  } else if (current === 'party') {
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 1];
    translateY = progress.interpolate({ inputRange: steps, outputRange: [0, -30, 0, -30, 0, 0].map((v) => v * k) });
    rotate = progress.interpolate({ inputRange: steps, outputRange: ['0deg', '-12deg', '0deg', '12deg', '0deg', '0deg'] });
    scaleY = progress.interpolate({ inputRange: steps, outputRange: [1, 1.1, 0.85, 1.1, 0.85, 1] });
  }

  const bubbleScale = progress.interpolate({ inputRange: [0, 0.12, 0.85, 1], outputRange: [0, 1.15, 1, 0] });
  const emoteEmoji = EMOTES.find((candidate) => candidate.id === current)?.emoji;

  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Animated.View style={{ flex: 1, transform: [{ translateY: floatY }] }}>
        <Animated.View
          style={{
            flex: 1,
            transformOrigin: 'bottom',
            transform: [{ translateX }, { translateY }, { rotate }, { scaleX }, { scaleY }],
          }}
        >
          <View
            style={{
              position: 'absolute',
              left: (size - CHARACTER_CANVAS) / 2,
              top: (size - CHARACTER_CANVAS) / 2,
              width: CHARACTER_CANVAS,
              height: CHARACTER_CANVAS,
              transform: [{ scale: k }],
            }}
          >
            <Character />
          </View>
        </Animated.View>
      </Animated.View>

      {/* Sombra en el suelo */}
      <View style={[styles.shadow, { width: size * 0.5, left: size * 0.25, height: size * 0.06, borderRadius: size }]} />

      {current === 'party' &&
        CONFETTI.map((emoji, index) => {
          const angle = (index / CONFETTI.length) * Math.PI * 2;
          const distance = size * 0.55;
          return (
            <Animated.Text
              key={index}
              style={[
                styles.confetti,
                {
                  left: size / 2 - 8,
                  top: size / 2 - 8,
                  fontSize: Math.max(10, size * 0.13),
                  opacity: progress.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
                  transform: [
                    { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * distance] }) },
                    { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * distance - size * 0.2] }) },
                  ],
                },
              ]}
            >
              {emoji}
            </Animated.Text>
          );
        })}

      {showBubble && current && emoteEmoji && (
        <Animated.View style={[styles.bubble, { right: -size * 0.05, top: -size * 0.08, transform: [{ scale: bubbleScale }] }]}>
          <Text style={{ fontSize: Math.max(12, size * 0.16) }}>{emoteEmoji}</Text>
        </Animated.View>
      )}
    </View>
  );
}

/** Memorizado: los juegos se redibujan en cada cuadro y el personaje solo cambia con sus props. */
export default React.memo(CharacterStage);

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
  },
  confetti: {
    position: 'absolute',
  },
  bubble: {
    position: 'absolute',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
});
