/**
 * Maison de contenu (Bibliothèque, Vidéothèque, Formations, Audiothèque) :
 * bandeau de la maison puis deux sections.
 *  · Découvrir : mise en avant, reprise, nouveautés, catégories, rangées (site : createHousePages.jsx).
 *  · Explorer : recherche, catégories, grille (recherche conservée de l'app).
 * Source site : LibraryPages.jsx / ContentLists.jsx. Ne parle qu'aux stores (R-LAY-5).
 */

import React, {useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, FlatList, Pressable, ScrollView, View, StyleSheet} from 'react-native';
import type {Content} from '@core/utils/contentDisplay';
import {
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  Text,
  TextField,
  useTheme,
} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {continueStore, type ContinueEntry} from '@shared/store';
import {
  continueContentId,
  HOUSE_VISUALS,
  type HouseId,
} from '@shared/houses/houseVisuals';
import {CategoryChips} from '../components/CategoryChips';
import {CategoryGrid} from '../components/CategoryGrid';
import {CategoryRail} from '../components/CategoryRail';
import {ContentCard} from '../components/ContentCard';
import {ContentFeatured} from '../components/ContentFeatured';
import {ContentRail} from '../components/ContentRail';
import {HouseBanner, type HouseSection} from '../components/HouseBanner';
import {categoryChips, childrenOf, findNode, flattenNodes, pathTo} from '../logic/categoryTree';
import {contentErrorKey} from '../logic/errorKey';
import {isRecent} from '../logic/recent';
import {refreshHouseCategories} from '../store/categoryRefresh';
import {HOUSE_STORES, type DiscoverHouse} from '../store/houseStores';
import {contentDetailStore} from '../store/detailStore';
import {HOUSE_RAILS} from '../store/railsStore';

const SEARCH_DEBOUNCE_MS = 350;
const NEW_RAIL_SIZE = 10;
const RESUME_ICON_BOX = 42;

export type LibraryDiscoverScreenProps = {
  /** Maison affichée (défaut : Bibliothèque). */
  house?: DiscoverHouse;
  onOpenItem: (item: Content) => void;
  /** Ouvre une fiche par son identifiant (rangée « Reprendre »). */
  onOpenId?: (id: number) => void;
  /** Passe à une autre maison depuis le sélecteur du bandeau. */
  onSwitchHouse?: (house: HouseId) => void;
};

export function LibraryDiscoverScreen({
  house = 'library',
  onOpenItem,
  onOpenId,
  onSwitchHouse,
}: LibraryDiscoverScreenProps) {
  const stores = HOUSE_STORES[house];
  const railsStore = HOUSE_RAILS[house];
  const visual = HOUSE_VISUALS[house];
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const [text, setText] = useState('');
  const [section, setSection] = useState<HouseSection>('discover');
  // Explorer : true = liste de tous les contenus au lieu des cartes de catégories.
  const [browseAll, setBrowseAll] = useState(false);
  const [entry, setEntry] = useState<ContinueEntry | null>(null);

  const cat = useSyncExternalStore(
    stores.catalogue.subscribe,
    stores.catalogue.getState,
  );
  const browse = useSyncExternalStore(
    stores.browse.subscribe,
    stores.browse.getState,
  );
  // Catégorie ouverte dans Explorer (null : liste des catégories principales).
  const categoryId = browse.categoryId;
  const search = useSyncExternalStore(
    stores.search.subscribe,
    stores.search.getState,
  );
  const categories = useSyncExternalStore(
    cb => stores.categories.subscribe(() => cb()),
    () => stores.categories.getState(),
  );
  const tree = useSyncExternalStore(
    cb => stores.tree.subscribe(() => cb()),
    () => stores.tree.getState(),
  );
  const rails = useSyncExternalStore(railsStore.subscribe, railsStore.getState);

  useEffect(() => {
    stores.catalogue.load();
    stores.categories.load();
    stores.tree.load();
    railsStore.load();
  }, [stores, railsStore]);

  useEffect(() => {
    let alive = true;
    continueStore.get().then(e => {
      if (alive) {
        setEntry(e);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  // Recherche différée : un appel par pause de saisie, jamais à chaque lettre.
  useEffect(() => {
    const id = setTimeout(
      () => { stores.search.setQuery(text, categoryId); },
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(id);
  }, [stores, text, categoryId]);

  const searching = text.trim() !== '';
  // Catégorie ouverte : liste de la route de navigation (contenus DIRECTS seulement).
  const list = searching ? search : categoryId !== null ? browse : cat;
  const items = list.items;
  const loading = list.status === 'loading' || list.status === 'idle';
  const treeNodes = useMemo(() => tree.data ?? [], [tree.data]);
  // Chips = chemin de la catégorie choisie + son niveau suivant (arbre du Worker).
  const categoryList = useMemo(
    () => categoryChips(treeNodes, categoryId),
    [treeNodes, categoryId],
  );
  // Noms de TOUTES les catégories (y compris celles sans contenu direct).
  const nameById = useMemo(() => {
    const map = new Map<number, string>();
    (categories.data ?? []).forEach(c => map.set(c.id, c.name));
    flattenNodes(treeNodes).forEach(n => map.set(n.id, n.name));
    return map;
  }, [categories.data, treeNodes]);

  const categoryName = useCallback(
    (item: Content): string | null =>
      (item.categoryId !== null ? nameById.get(item.categoryId) : undefined) ?? null,
    [nameById],
  );

  // Catégorie ouverte mais vide : la structure du téléphone est peut-être périmée
  // (catégorie désactivée ou déplacée depuis). Une seule actualisation par catégorie ;
  // si elle a disparu de l'arbre, retour à la liste des catégories.
  const checkedEmpty = useRef<number | null>(null);
  useEffect(() => {
    const id = categoryId;
    if (
      id === null ||
      searching ||
      browse.status !== 'success' ||
      browse.items.length > 0 ||
      browse.subcategories.length > 0 ||
      checkedEmpty.current === id
    ) {
      return;
    }
    checkedEmpty.current = id;
    refreshHouseCategories(house).then(() => {
      const fresh = stores.tree.getState().data;
      if (fresh && findNode(fresh, id) === null) {
        stores.browse.open(null);
      }
    });
  }, [categoryId, browse.status, browse.items.length, browse.subcategories.length, searching, house, stores]);

  // Catégorie introuvable côté Worker (désactivée ou sans contenu publié depuis) :
  // on actualise la structure, puis retour à la liste des catégories.
  useEffect(() => {
    if (categoryId === null || browse.status !== 'error' || browse.errorCode !== 'CATEGORY_NOT_FOUND') {
      return;
    }
    refreshHouseCategories(house).then(() => { stores.browse.open(null); });
  }, [categoryId, browse.status, browse.errorCode, house, stores]);

  const open = useCallback(
    (item: Content) => {
      contentDetailStore.seed(item);
      onOpenItem(item);
    },
    [onOpenItem],
  );

  const onEnd = useCallback(() => {
    if (searching) {
      stores.search.loadMore();
    } else if (categoryId !== null) {
      stores.browse.loadMore();
    } else {
      stores.catalogue.loadMore();
    }
  }, [searching, categoryId, stores.browse, stores.catalogue, stores.search]);

  const banner = (
    <HouseBanner
      houseId={house}
      section={section}
      onSwitchHouse={onSwitchHouse}
      onSection={setSection}
    />
  );

  /* ------------------------------ DÉCOUVRIR ------------------------------ */
  if (section === 'discover') {
    const featured = rails.newest[0];
    const newRail = rails.newest.slice(1, 1 + NEW_RAIL_SIZE);
    const resumeId = entry && entry.house === house ? continueContentId(entry) : null;
    const railsLoading = rails.status === 'loading' || rails.status === 'idle';

    let body: React.ReactNode = null;
    if (railsLoading) {
      body = <LoadingState accessibilityLabel={t('content.loading')} />;
    } else if (rails.status === 'error') {
      body = (
        <ErrorState
          message={t(contentErrorKey(rails.errorKind))}
          retryLabel={t('common.retry')}
          onRetry={() => { refreshHouseCategories(house); railsStore.load({force: true}); }}
          testID="library-error"
        />
      );
    } else if (!featured) {
      body = <EmptyState message={t('content.categoryEmpty')} testID="library-empty" />;
    } else {
      body = (
        <>
          <ContentFeatured
            item={featured}
            eyebrow={t('content.discoverTitle')}
            ctaLabel={t('content.discoverCta')}
            onPress={open}
          />

          {resumeId !== null && entry && onOpenId ? (
            <View>
              <Pressable
                onPress={() => onOpenId(resumeId)}
                accessibilityRole="button"
                testID="library-resume"
                style={[
                  styles.pressable1,
                  {backgroundColor: colors.bgSurface, borderColor: colors.goldBorder, borderRadius: radii.lg, gap: spacing.md},
                ]}>
                <View
                  style={[
                    styles.view1,
                    {backgroundColor: colors.bgSurfaceAlt, borderColor: colors.borderLight, borderRadius: radii.md, height: RESUME_ICON_BOX, width: RESUME_ICON_BOX},
                  ]}>
                  <Icon name={visual.icon} size={22} color={colors.textSecondary} />
                </View>
                <View style={styles.view2}>
                  <Text variant="micro" color="muted" style={styles.text1}>
                    {t('content.continueSection')}
                  </Text>
                  <Text variant="cardTitle" numberOfLines={1}>
                    {entry.title}
                  </Text>
                </View>
              </Pressable>
            </View>
          ) : null}

          {newRail.length > 0 ? (
            <ContentRail
              title={t('content.newTitle')}
              houseId={house}
              items={newRail}
              categoryName={categoryName}
              onOpen={open}
              onSeeAll={() => {
                stores.browse.open(null);
                setBrowseAll(true);
                setSection('explore');
              }}
              testID="rail-new"
            />
          ) : null}

          {categoryList.length > 0 ? (
            <View style={{gap: spacing.md}}>
              <Text
                variant="subtitle"
                accessibilityRole="header"
                style={styles.text2}>
                {t('content.browseByCategory')}
              </Text>
              <CategoryChips
                categories={categoryList}
                selectedId={null}
                showCount
                onSelect={id => {
                  stores.browse.open(id);
                  setSection('explore');
                }}
              />
            </View>
          ) : null}

          {rails.rails.map(r => (
            <ContentRail
              key={r.categoryId}
              title={r.name}
              houseId={house}
              items={r.items}
              categoryName={categoryName}
              onOpen={open}
              onSeeAll={() => {
                stores.browse.open(r.categoryId);
                setSection('explore');
              }}
              testID={`rail-category-${r.categoryId}`}
            />
          ))}
        </>
      );
    }

    return (
      <ScrollView
        style={[styles.scrollView1, {backgroundColor: colors.bgApp}]}
        contentContainerStyle={[styles.scrollView2, {gap: spacing.xxl, paddingBottom: spacing.xxxl}]}
        testID="screen-library">
        {banner}
        {body}
      </ScrollView>
    );
  }

  /* ------------------------------- EXPLORER ------------------------------- */
  const wide = visual.kind === 'video' || visual.kind === 'course';
  const columns = wide ? 1 : 2;

  // Explorer : cartes de catégories (niveau racine), puis on descend de niveau en niveau.
  const showCategories = !searching && !browseAll && categoryId === null && treeNodes.length > 0;
  const path = categoryId !== null ? pathTo(treeNodes, categoryId) : [];
  // Sous-catégories : celles de la route de navigation une fois reçues, l'arbre connu en attendant.
  const subCategories =
    !searching && categoryId !== null
      ? browse.status === 'success'
        ? browse.subcategories
        : childrenOf(treeNodes, categoryId)
      : [];
  // Catégorie avec sous-catégories : cartes en haut, puis SES contenus directs en rangée séparée.
  const subsMode = subCategories.length > 0;
  const parentName = path.length > 1 ? path[path.length - 2].name : t('content.allCategories');
  const goBack = () => {
    if (path.length > 1) {
      stores.browse.open(path[path.length - 2].id);
    } else {
      stores.browse.open(null);
      setBrowseAll(false);
    }
  };
  const selectCategory = (id: number) => { stores.browse.open(id); };

  const header = (
    <View style={{gap: spacing.md, paddingBottom: spacing.md}}>
      {banner}
      <View style={{paddingHorizontal: spacing.xl}}>
        <TextField
          label={t('app.catalogue.searchLabel')}
          value={text}
          onChangeText={setText}
          placeholder={
            house === 'audio'
              ? t('app.player.searchAudio')
              : house === 'videos'
              ? t('app.player.searchVideo')
              : house === 'formations'
              ? t('app.formation.search')
              : t('library.searchPlaceholder')
          }
          testID="library-search"
        />
      </View>
      {showCategories ? (
        <View style={{gap: spacing.md}}>
          <Text variant="subtitle" accessibilityRole="header" style={{paddingHorizontal: spacing.xl}}>
            {t('content.categoriesTitle')}
          </Text>
          <CategoryGrid
            categories={childrenOf(treeNodes, null)}
            houseId={house}
            columns={columns}
            onSelect={selectCategory}
          />
          <Pressable
            onPress={() => setBrowseAll(true)}
            accessibilityRole="button"
            testID="explore-all"
            style={[styles.pressable2, {paddingHorizontal: spacing.xl}]}>
            <Text variant="bodySmallStrong" color="secondary" style={styles.text3}>
              {t('content.seeAllContents')}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {!showCategories && (categoryId !== null || (browseAll && !searching)) ? (
        <View style={{gap: spacing.sm, paddingHorizontal: spacing.xl}}>
          <Pressable onPress={goBack} accessibilityRole="button" testID="explore-back">
            <Text variant="bodySmallStrong" color="secondary">
              {`‹ ${parentName}`}
            </Text>
          </Pressable>
          <Text variant="subtitle" accessibilityRole="header">
            {categoryId !== null
              ? path.map(n => n.name).join(' › ') || nameById.get(categoryId) || ''
              : t('content.allContents')}
          </Text>
        </View>
      ) : null}
      {subsMode ? (
        <View style={{gap: spacing.md}}>
          <Text variant="bodySmallStrong" color="secondary" style={{paddingHorizontal: spacing.xl}}>
            {t('content.subcategoriesTitle')}
          </Text>
          <CategoryRail categories={subCategories} houseId={house} onSelect={selectCategory} />
        </View>
      ) : null}
      {subsMode && browse.items.length > 0 ? (
        <ContentRail
          title={t('content.inCategoryTitle')}
          houseId={house}
          items={browse.items}
          categoryName={categoryName}
          onOpen={open}
          onEndReached={onEnd}
          loadingMore={browse.loadingMore}
          inset={spacing.xl}
          testID="category-direct-files"
        />
      ) : null}
      {subsMode && browse.status === 'loading' && browse.items.length === 0 ? (
        <LoadingState accessibilityLabel={t('content.loading')} />
      ) : null}
      {subsMode && browse.status === 'error' && categoryId !== null ? (
        <ErrorState
          message={t(contentErrorKey(browse.errorKind))}
          retryLabel={t('common.retry')}
          onRetry={() => { stores.browse.open(categoryId, {force: true}); }}
          testID="library-error"
        />
      ) : null}
      {searching && list.status === 'success' && items.length > 0 ? (
        <Text
          variant="subtitle"
          style={{paddingHorizontal: spacing.xl}}
          accessibilityRole="header">
          {t('app.catalogue.resultsTitle')}
        </Text>
      ) : null}
    </View>
  );

  let body: React.ReactNode = null;
  if (showCategories || subsMode) {
    body = null;
  } else if (loading && items.length === 0) {
    body = <LoadingState accessibilityLabel={t('content.loading')} />;
  } else if (list.status === 'error' && items.length === 0) {
    body = (
      <ErrorState
        message={t(contentErrorKey(list.errorKind))}
        retryLabel={t('common.retry')}
        onRetry={() => {
          if (searching) {
            stores.search.setQuery(text, categoryId);
          } else if (categoryId !== null) {
            refreshHouseCategories(house);
            stores.browse.open(categoryId, {force: true});
          } else {
            refreshHouseCategories(house);
            stores.catalogue.load({force: true});
          }
        }}
        testID="library-error"
      />
    );
  } else if (items.length === 0) {
    const message = searching
      ? t('app.catalogue.noResults')
      : categoryId !== null
      ? t('content.categoryEmpty')
      : house === 'audio'
      ? t('app.player.audioEmpty')
      : house === 'videos'
      ? t('app.player.videoEmpty')
      : house === 'formations'
      ? t('app.formation.listEmpty')
      : t('app.catalogue.libraryEmpty');
    body = <EmptyState message={message} testID="library-empty" />;
  }

  return (
    <View style={[styles.view2, {backgroundColor: colors.bgApp}]} testID="screen-library">
      <FlatList
        data={body || showCategories || subsMode ? [] : items}
        key={columns}
        numColumns={columns}
        keyExtractor={item => String(item.id)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        ListEmptyComponent={body ?? undefined}
        columnWrapperStyle={
          columns > 1 ? {gap: spacing.md, paddingHorizontal: spacing.xl} : undefined
        }
        contentContainerStyle={[styles.flatList1, {gap: spacing.lg, paddingBottom: spacing.xxxl}]}
        renderItem={({item}) => (
          <View style={columns > 1 ? styles.view2 : {paddingHorizontal: spacing.xl}}>
            <ContentCard
              item={item}
              categoryName={categoryName(item)}
              badge={isRecent(item.createdAt) ? t('content.newBadge') : null}
              onPress={open}
            />
          </View>
        )}
        onEndReached={showCategories || subsMode ? undefined : onEnd}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          list.loadingMore && !subsMode ? (
            <ActivityIndicator
              color={colors.bluePrimary}
              accessibilityLabel={t('content.loading')}
            />
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pressable1: {
    alignItems: 'center',
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 15.5,
    paddingVertical: 13.5,
  },
  view1: {alignItems: 'center', borderWidth: 1, justifyContent: 'center'},
  view2: {flex: 1},
  text1: {textTransform: 'uppercase'},
  text2: {paddingHorizontal: 2.5},
  scrollView1: {flex: 1},
  scrollView2: {paddingTop: 24.5},
  pressable2: {alignSelf: 'flex-start'},
  text3: {textDecorationLine: 'underline'},
  flatList1: {paddingTop: 24.5},
});
