/**
 * Fiche détail d'un contenu (site : ContentDetail.jsx + ContentDetail.css).
 * Héros (mesuré sur les captures du site, 720 px = 360 dp) : carte pleine largeur,
 * l'image du contenu occupe TOUTE la carte (dégradé sombre dessus), bouton
 * « Retour » en haut à gauche, puis pastille, titre et boutons centrés.
 */

import React, {useEffect, useState, useSyncExternalStore} from 'react';
import {Image, Pressable, ScrollView, Share, StyleSheet, View} from 'react-native';
import type {Content, ContentType} from '@core/utils/contentDisplay';
import {contentAuthor, formatDuration, levelKey} from '@core/utils/contentDisplay';
import {
  ErrorState,
  Icon,
  LoadingState,
  Scrim,
  Text,
  useTheme,
  withAlpha,
  type IconName,
} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {favoritesStore, selectionsStore} from '@shared/store';
import {HOUSE_VISUALS, houseOfType} from '@shared/houses/houseVisuals';
import {ContentCover} from '../components/ContentCover';
import {ContentRail} from '../components/ContentRail';
import {PartsSection} from '../components/PartsSection';
import {contentErrorKey} from '../logic/errorKey';
import type {ProgramModule} from '../logic/formationTree';
import {isRecent} from '../logic/recent';
import {contentDetailStore} from '../store/detailStore';
import {contentBestAssetStore} from '../store/bestAssetStore';
import {contentSimilarStore} from '../store/similarStore';

/** Hauteur minimale du héros selon le format (site : .dsi-cd-hero). */
const HERO_MIN = {book: 602, video: 340, course: 340, audio: 400} as const;
const ROUND = 45;
const LONG_TEXT = 220;
const PRIMARY_ICON: Record<ContentType, IconName> = {
  book: 'BookIcon',
  video: 'PlayIcon',
  audio: 'HeadphonesIcon',
  training: 'GraduationIcon',
};

export type ContentDetailScreenProps = {
  id: number;
  onRead: (
    id: number,
    title: string,
    type?: ContentType,
    thumbnailUrl?: string | null,
  ) => void;
  /** Ouvre une partie (lecteur ou lecteur audio/vidéo) depuis la section « Parties ». */
  onOpenModule?: (module: ProgramModule) => void;
  /** Ouvre la liste des parties d'une œuvre composée (livre, audio, vidéo). */
  onOpenParts?: (id: number, title: string, type: ContentType) => void;
  /** Ouvre la fiche d'un contenu de la rangée « Dans la même catégorie ». */
  onOpenItem?: (item: Content) => void;
  /** Bouton « Retour » du héros. */
  onBack?: () => void;
};

export function ContentDetailScreen({id, onRead, onOpenParts, onOpenModule, onOpenItem, onBack}: ContentDetailScreenProps) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const st = useSyncExternalStore(
    contentDetailStore.subscribe,
    contentDetailStore.getState,
  );
  const similar = useSyncExternalStore(
    contentSimilarStore.subscribe,
    contentSimilarStore.getState,
  );

  const best = useSyncExternalStore(
    contentBestAssetStore.subscribe,
    contentBestAssetStore.getState,
  );

  const [favorite, setFavorite] = useState(false);
  const [selected, setSelected] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    favoritesStore.has(String(id)).then(v => {
      if (alive) {
        setFavorite(v);
      }
    });
    selectionsStore.has(String(id)).then(v => {
      if (alive) {
        setSelected(v);
      }
    });
    setExpanded(false);
    setImageFailed(false);
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    contentDetailStore.load(id);
  }, [id]);

  const loaded = st.id === id && st.status === 'success' ? st.item : null;
  useEffect(() => {
    if (loaded) {
      contentSimilarStore.load(loaded);
      contentBestAssetStore.load(loaded);
    }
  }, [loaded]);

  if (st.id !== id || st.status === 'loading' || st.status === 'idle') {
    return <LoadingState fill accessibilityLabel={t('content.loading')} />;
  }
  if (st.status === 'error' || !st.item) {
    return (
      <ErrorState
        message={t(contentErrorKey(st.errorKind))}
        retryLabel={t('common.retry')}
        onRetry={() => { contentDetailStore.load(id, {force: true}); }}
        testID="detail-error"
      />
    );
  }

  const item = st.item;
  const houseId = houseOfType(item.type);
  const visual = HOUSE_VISUALS[houseId];
  const author = contentAuthor(item);
  // Fichier retenu par le Worker : sa durée complète celle de la fiche, sa qualité et sa langue deviennent des puces.
  const asset = best.id === item.id ? best.asset : null;
  const duration = formatDuration(item.durationSeconds ?? asset?.durationSeconds);
  const lk = levelKey(item.level);
  const description = item.description ?? '';
  const longText = description.length > LONG_TEXT;
  const heroImage =
    item.thumbnailUrl && !imageFailed ? {uri: item.thumbnailUrl} : visual.image;
  const dark = withAlpha(colors.bgDarkPremium, 0.55);

  const chips: string[] = [];
  if (isRecent(item.createdAt)) {
    chips.push(t('content.newBadge'));
  }
  if (lk) {
    chips.push(t(`houses.filters.${lk}`));
  }
  if (duration) {
    chips.push(duration);
  }
  if (asset?.quality) {
    chips.push(asset.quality.toUpperCase());
  }
  if (asset?.language && asset.language.toLowerCase() !== item.language.toLowerCase()) {
    chips.push(asset.language.toUpperCase());
  }
  if (item.partsCount > 0) {
    chips.push(t('content.partsCount', {count: item.partsCount}));
  }
  if (item.likeCount > 0) {
    chips.push(t('content.likeCount', {count: item.likeCount}));
  }
  // Œuvre composée hors formation : le bouton ouvre la liste de ses parties.
  const opensParts = item.partsCount > 0 && item.type !== 'training' && !!onOpenParts;

  const entry = {
    id: String(item.id),
    house: houseId,
    title: item.title,
    path: '',
  };

  const primaryLabel = opensParts
    ? t('content.openParts')
    : item.type === 'audio'
      ? t('app.player.listen')
      : item.type === 'video'
      ? t('app.player.watch')
      : item.type === 'training'
      ? t('app.formation.open')
      : t('app.reader.read');

  const roundButton = (
    active: boolean,
    icon: IconName,
    label: string,
    onPress: () => void,
    testID: string,
  ) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{selected: active}}
      testID={testID}
      style={[
        styles.pressable1,
        {backgroundColor: active ? withAlpha(colors.goldPrestige, 0.3) : dark, borderColor: active ? colors.goldPrestige : withAlpha(colors.textOnDark, 0.3), borderRadius: radii.round, height: ROUND, width: ROUND},
      ]}>
      <Icon name={icon} size={22} color={colors.textOnDark} />
    </Pressable>
  );

  const card = {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.lg,
    gap: 11,
    paddingBottom: 21.5,
    paddingHorizontal: 25,
    paddingTop: 23,
  } as const;

  return (
    <ScrollView
      style={[styles.scrollView1, {backgroundColor: colors.bgApp}]}
      contentContainerStyle={[styles.scrollView2, {gap: spacing.xxl, paddingBottom: spacing.xxxl}]}
      testID="screen-content-detail">
      <View
        style={[
          styles.hero,
          styles.view1,
          {backgroundColor: colors.houseBannerBg, borderColor: colors.goldBorder, borderRadius: radii.lg, minHeight: HERO_MIN[visual.kind], paddingHorizontal: spacing.xl},
        ]}>
        <Image
          source={heroImage}
          style={styles.fill}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessible={false}
        />
        <Scrim from={0.2} to={0.92} />
        <View style={styles.view2}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              testID="detail-back"
              style={[
                styles.pressable2,
                {backgroundColor: withAlpha(colors.bgDarkPremium, 0.8), borderRadius: radii.pill},
              ]}>
              <Text variant="bodySmallStrong" color="onDark">
                {t('common.back')}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <ContentCover
          thumbnailUrl={item.thumbnailUrl}
          houseId={houseId}
          style={[
            styles.contentCover3,
            visual.kind === 'book' ? styles.contentCover1 : styles.contentCover2,
            {borderColor: colors.goldBorder},
          ]}
        />
        <View style={styles.view3}>
          {chips.length > 0 ? (
            <View
              style={[styles.view4, {gap: spacing.sm}]}>
              {chips.map(chip => (
                <View
                  key={chip}
                  style={[
                    styles.view5,
                    {backgroundColor: withAlpha(colors.goldPrestige, 0.16), borderColor: colors.goldBorder, borderRadius: radii.pill},
                  ]}>
                  <Text variant="bodySmallStrong" color="onDark" style={styles.text1}>
                    {chip}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          <Text
            variant="title"
            color="onDark"
            accessibilityRole="header"
            style={styles.text2}>
            {item.title}
          </Text>
          {author ? (
            <Text
              variant="bodyMedium"
              color="onDark"
              style={styles.text3}>
              {author}
            </Text>
          ) : null}
          <View
            style={styles.view6}>
            <Pressable
              onPress={() =>
                opensParts && onOpenParts
                  ? onOpenParts(item.id, item.title, item.type)
                  : onRead(item.id, item.title, item.type, item.thumbnailUrl)
              }
              accessibilityRole="button"
              accessibilityLabel={primaryLabel}
              testID="detail-open"
              style={[
                styles.pressable3,
                {backgroundColor: colors.goldPrestige, borderRadius: radii.md, gap: spacing.sm, paddingHorizontal: spacing.md},
              ]}>
              <Icon name={PRIMARY_ICON[item.type]} size={20} color={colors.bgDarkPremium} />
              <Text variant="bodyStrong" style={{color: colors.bgDarkPremium}}>
                {primaryLabel}
              </Text>
            </Pressable>
            {roundButton(
              favorite,
              'BookmarkIcon',
              favorite ? t('content.detail.removeFav') : t('content.detail.addFav'),
              () => { favoritesStore.toggle(entry).then(setFavorite); },
              'detail-favorite',
            )}
            {roundButton(
              selected,
              selected ? 'CheckIcon' : 'PlusIcon',
              selected ? t('content.detail.removeSel') : t('content.detail.addSel'),
              () => { selectionsStore.toggle(entry).then(setSelected); },
              'detail-select',
            )}
            {roundButton(
              false,
              'ShareIcon',
              t('content.detail.share'),
              () => {
                Share.share({title: item.title, message: item.title}).catch(() => undefined);
              },
              'detail-share',
            )}
          </View>
        </View>
      </View>
      {description ? (
        <View style={card}>
          <Text variant="subtitle" accessibilityRole="header">
            {t('content.detail.aboutTitle')}
          </Text>
          <Text
            variant="bodyMedium"
            color="secondary"
            style={styles.text4}
            numberOfLines={expanded || !longText ? undefined : 4}>
            {description}
          </Text>
          {longText ? (
            <Pressable
              onPress={() => setExpanded(v => !v)}
              accessibilityRole="button"
              testID="detail-more"
              style={styles.pressable4}>
              <Text variant="bodySmallStrong" color="secondary" style={styles.text5}>
                {expanded ? t('content.detail.readLess') : t('content.detail.readMore')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {item.partsCount > 0 && onOpenModule ? (
        <PartsSection id={item.id} title={item.title} house={houseId} onOpenModule={onOpenModule} />
      ) : null}

      {similar.id === item.id && similar.items.length > 0 && onOpenItem ? (
        <ContentRail
          title={t('content.detail.similarTitle')}
          houseId={houseId}
          items={similar.items}
          onOpen={it => {
            contentDetailStore.seed(it);
            onOpenItem(it);
          }}
          testID="rail-similar"
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0},
  hero: {borderWidth: 1, justifyContent: 'space-between', overflow: 'hidden'},
  pressable1: {alignItems: 'center', borderWidth: 1, justifyContent: 'center'},
  scrollView1: {flex: 1},
  scrollView2: {paddingTop: 28.5},
  view1: {paddingBottom: 48, paddingTop: 17},
  view2: {alignItems: 'flex-start'},
  pressable2: {alignItems: 'center', height: 33, justifyContent: 'center', paddingHorizontal: 13.5},
  contentCover1: {width: '50%'},
  contentCover2: {width: '86%'},
  contentCover3: {alignSelf: 'center', marginVertical: 16},
  view3: {alignItems: 'center', gap: 14},
  view4: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center'},
  view5: {borderWidth: 1, paddingHorizontal: 11, paddingVertical: 3},
  text1: {fontSize: 13},
  text2: {textAlign: 'center'},
  text3: {opacity: 0.88, textAlign: 'center'},
  view6: {
    alignItems: 'center',
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    marginTop: 7,
  },
  pressable3: {
    alignItems: 'center',
    flexDirection: 'row',
    flex: 1,
    justifyContent: 'center',
    minHeight: 51.5,
    minWidth: 0,
  },
  text4: {lineHeight: 24},
  pressable4: {alignSelf: 'flex-start'},
  text5: {textDecorationLine: 'underline'},
});
