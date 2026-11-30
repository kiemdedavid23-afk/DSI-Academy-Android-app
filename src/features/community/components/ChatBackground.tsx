/**
 * Fond de discussion dessiné par le code : dégradé + motif léger (points, anneaux,
 * losanges, étoiles, vagues). Aucune image. Remplit le parent et accueille ses enfants.
 */

import React, {useId, useMemo, useState} from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import Svg, {Circle, Defs, LinearGradient, Path, Rect, Stop} from 'react-native-svg';
import type {ChatThemeDef} from '../chatTheme/chatThemes';

type Props = {
  theme: ChatThemeDef;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

const TWO_32 = 4294967296;

/** Entier non signé sur 32 bits (même résultat que `x >>> 0`, sans opérateur bit à bit). */
function u32(x: number): number {
  return ((x % TWO_32) + TWO_32) % TWO_32;
}

/** Décalage logique à droite sur 32 bits (`x >>> n`). */
function shr(x: number, n: number): number {
  return Math.floor(u32(x) / 2 ** n);
}

/** Opération bit à bit sur 32 bits, bit par bit, avec de l'arithmétique seulement. */
function combine(a: number, b: number, op: (x: number, y: number) => number): number {
  let x = u32(a);
  let y = u32(b);
  let result = 0;
  let weight = 1;
  for (let i = 0; i < 32; i += 1) {
    const bx = x % 2;
    const by = y % 2;
    result += op(bx, by) * weight;
    x = (x - bx) / 2;
    y = (y - by) / 2;
    weight *= 2;
  }
  return result;
}

const xor32 = (a: number, b: number) => combine(a, b, (x, y) => (x === y ? 0 : 1));
const or32 = (a: number, b: number) => combine(a, b, (x, y) => (x + y > 0 ? 1 : 0));

/** Générateur déterministe : le motif d'un thème est toujours le même. */
function rng(seed: number) {
  let a = u32(seed);
  return () => {
    a = u32(a + 0x6d2b79f5);
    let t = a;
    t = Math.imul(xor32(t, shr(t, 15)), or32(t, 1));
    t = xor32(t, t + Math.imul(xor32(t, shr(t, 7)), or32(t, 61)));
    return xor32(t, shr(t, 14)) / TWO_32;
  };
}

function seedOf(id: string): number {
  return [...id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7);
}

type Mark = {key: number; kind: 'circle' | 'ring' | 'path'; x: number; y: number; r: number; d?: string};

function buildMarks(theme: ChatThemeDef, w: number, h: number): Mark[] {
  if (theme.pattern === 'none') {
    return [];
  }
  const rand = rng(seedOf(theme.id));
  const count = Math.max(10, Math.min(70, Math.round((w * h) / 8000)));
  const marks: Mark[] = [];
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 4 + rand() * 9;
    switch (theme.pattern) {
      case 'dots':
        marks.push({key: i, kind: 'circle', x, y, r: r / 3});
        break;
      case 'rings':
        marks.push({key: i, kind: 'ring', x, y, r});
        break;
      case 'diamonds':
        marks.push({key: i, kind: 'path', x, y, r, d: `M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y} Z`});
        break;
      case 'stars': {
        const s = r * 0.28;
        marks.push({key: i, kind: 'path', x, y, r, d: `M${x} ${y - r} Q${x + s} ${y - s} ${x + r} ${y} Q${x + s} ${y + s} ${x} ${y + r} Q${x - s} ${y + s} ${x - r} ${y} Q${x - s} ${y - s} ${x} ${y - r} Z`});
        break;
      }
      case 'waves':
        marks.push({key: i, kind: 'path', x, y, r, d: `M${x - r * 1.5} ${y} Q${x - r * 0.75} ${y - r * 0.8} ${x} ${y} T${x + r * 1.5} ${y}`});
        break;
    }
  }
  return marks;
}

export function ChatBackground({theme, style, children}: Props) {
  const id = `chatbg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [size, setSize] = useState({width: 0, height: 0});
  const marks = useMemo(
    () => buildMarks(theme, size.width, size.height),
    [theme, size.width, size.height],
  );
  const last = theme.bg.length - 1;
  return (
    <View
      style={[styles.view1, {backgroundColor: theme.bg[0]}, style]}
      onLayout={e => setSize(e.nativeEvent.layout)}>
      {size.width > 0 && size.height > 0 ? (
        <Svg
          width={size.width}
          height={size.height}
          style={StyleSheet.absoluteFill}
          pointerEvents="none">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              {theme.bg.map((c, i) => (
                <Stop key={i} offset={last === 0 ? 0 : i / last} stopColor={c} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={size.width} height={size.height} fill={`url(#${id})`} />
          {marks.map(m =>
            m.kind === 'circle' ? (
              <Circle key={m.key} cx={m.x} cy={m.y} r={m.r} fill={theme.patternColor} opacity={theme.patternOpacity} />
            ) : m.kind === 'ring' ? (
              <Circle key={m.key} cx={m.x} cy={m.y} r={m.r} fill="none" stroke={theme.patternColor} strokeWidth={1.5} opacity={theme.patternOpacity} />
            ) : (
              <Path
                key={m.key}
                d={m.d}
                fill={theme.pattern === 'waves' ? 'none' : theme.patternColor}
                stroke={theme.pattern === 'waves' ? theme.patternColor : 'none'}
                strokeWidth={theme.pattern === 'waves' ? 1.6 : 0}
                strokeLinecap="round"
                opacity={theme.patternOpacity}
              />
            ),
          )}
        </Svg>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {overflow: 'hidden'},
});
