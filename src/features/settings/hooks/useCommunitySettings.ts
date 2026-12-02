/**
 * Réglages de la Communauté (confidentialité + notifications) pour les sous-pages des
 * Paramètres. Lecture à l'ouverture ; chaque interrupteur s'enregistre aussitôt (le Worker
 * reçoit toujours les six clés). En cas d'échec, l'interrupteur revient à sa valeur.
 */

import {useCallback, useEffect, useState, useSyncExternalStore} from 'react';
import {saveSettingsAction, settingsStore} from '@features/community/store/settingsStore';
import type {
  CommunitySettings,
  PrefsKey,
  PrivacyKey,
} from '@features/community/store/communityTypes';

export type CommunitySettingsMessage = {key: string; error: boolean};

export function useCommunitySettings() {
  const state = useSyncExternalStore(
    cb => settingsStore.subscribe(() => cb()),
    () => settingsStore.getState(),
  );
  const [draft, setDraft] = useState<CommunitySettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<CommunitySettingsMessage | null>(null);

  useEffect(() => {
    settingsStore.load({force: true});
  }, []);
  useEffect(() => {
    if (state.data) {
      setDraft(state.data);
    }
  }, [state.data]);

  const commit = useCallback(
    async (next: CommunitySettings) => {
      const previous = draft;
      setDraft(next);
      setBusy(true);
      setMessage(null);
      const res = await saveSettingsAction(next);
      setBusy(false);
      if (res.ok) {
        setMessage({key: 'communityApp.settings.saved', error: false});
      } else {
        setDraft(previous);
        setMessage({key: res.errorKey, error: true});
      }
    },
    [draft],
  );

  const setPrivacy = useCallback(
    (key: PrivacyKey, value: boolean) => {
      if (draft && !busy) {
        commit({...draft, privacy: {...draft.privacy, [key]: value}});
      }
    },
    [draft, busy, commit],
  );
  const setPrefs = useCallback(
    (key: PrefsKey, value: boolean) => {
      if (draft && !busy) {
        commit({...draft, prefs: {...draft.prefs, [key]: value}});
      }
    },
    [draft, busy, commit],
  );
  const reload = useCallback(() => {
    settingsStore.load({force: true});
  }, []);

  return {
    draft,
    loading: !draft && state.status !== 'error',
    errorKey: !draft && state.status === 'error' ? state.error : null,
    busy,
    message,
    setPrivacy,
    setPrefs,
    reload,
  };
}
