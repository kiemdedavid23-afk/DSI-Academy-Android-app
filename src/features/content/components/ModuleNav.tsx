/**
 * Barre Précédent / Suivant des lecteurs, visible seulement quand le contenu
 * est un module de la formation ouverte. Précharge aussi le module suivant
 * quand c'est un livre PDF (cache de 24 h).
 */

import React, {useEffect, useMemo, useSyncExternalStore} from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {prefetchNextModule} from '@core/media/prefetch';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {neighbors, positionOf, type ProgramModule} from '../logic/formationTree';
import {docReaderStore} from '../store/docReaderStore';
import {formationStore} from '../store/formationStore';
import {moduleNeighborsStore} from '../store/neighborsStore';
import {pdfReaderStore} from '../store/pdfReaderStore';
import {playerStore} from '../store/playerStore';
import {textReaderStore} from '../store/textReaderStore';

export const PREFETCH_DELAY_MS = 4000;

/** Ferme proprement le lecteur en cours (progression enregistrée) avant d'ouvrir le module voisin. */
export async function closeActiveReaders(): Promise<void> {
  await Promise.all([
    textReaderStore.close(),
    pdfReaderStore.close(),
    docReaderStore.close(),
    playerStore.close(),
  ]);
}

type Props = {contentId: number; onGo: (module: ProgramModule) => void};

export function ModuleNav({contentId, onGo}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const insets = useSafeAreaInsets();
  const st = useSyncExternalStore(formationStore.subscribe, formationStore.getState);
  const remote = useSyncExternalStore(moduleNeighborsStore.subscribe, moduleNeighborsStore.getState);
  const local = useMemo(() => neighbors(st.items, contentId), [st.items, contentId]);
  const localPos = useMemo(() => positionOf(st.items, contentId), [st.items, contentId]);
  // Programme non chargé (ou module absent) : voisins demandés au Worker (navigation, ordre de l'œuvre).
  const inProgram = localPos !== null;
  useEffect(() => {
    if (!inProgram) {
      moduleNeighborsStore.load(contentId);
    }
  }, [inProgram, contentId]);
  const useRemote = !inProgram && remote.id === contentId;
  const prev = useRemote ? remote.prev : local.prev;
  const next = useRemote ? remote.next : local.next;
  const pos = useRemote
    ? remote.index !== null && remote.total !== null
      ? {index: remote.index, total: remote.total}
      : null
    : localPos;

  useEffect(() => {
    if (!next || next.type !== 'book') {
      return undefined;
    }
    const timer = setTimeout(() => { prefetchNextModule(next.contentId); }, PREFETCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [next]);

  if (!prev && !next) {
    return null;
  }

  const go = (m: ProgramModule) => {
    closeActiveReaders().then(() => onGo(m));
  };

  const button = (m: ProgramModule | null, label: string, testID: string) =>
    m ? (
      <Pressable
        onPress={() => go(m)}
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${m.title}`}
        style={[
          styles.pressable1,
          {paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.md, borderColor: colors.borderLight, backgroundColor: colors.bgSurface},
        ]}
        testID={testID}>
        <Text variant="bodySmallStrong">{label}</Text>
        <Text variant="bodySmall" color="muted" numberOfLines={1}>
          {m.title}
        </Text>
      </Pressable>
    ) : (
      <View style={styles.view1} />
    );

  return (
    <View
      style={{gap: spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm + insets.bottom, backgroundColor: colors.bgApp}}
      testID="module-nav">
      {pos && pos.total > 1 ? (
        <Text variant="bodySmall" color="muted" style={styles.text1} testID="module-position">
          {t('app.formation.position', {index: pos.index, total: pos.total})}
        </Text>
      ) : null}
      <View style={[styles.view2, {gap: spacing.sm}]}>
        {button(prev, t('app.formation.previous'), 'module-prev')}
        {button(next, t('app.formation.next'), 'module-next')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressable1: {flex: 1, borderWidth: 1},
  view1: {flex: 1},
  view2: {flexDirection: 'row'},
  text1: {textAlign: 'center'},
});
