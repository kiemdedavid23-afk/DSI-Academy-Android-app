/** Non-lus par discussion, comptés sur les notifications reçues (approximatif, rapport §5). */

import {useEffect, useMemo, useSyncExternalStore} from 'react';
import {communityNotificationsStore, unreadOf} from '../store/communityNotificationsStore';

export function useUnreadByChat(): Record<string, number> {
  const state = useSyncExternalStore(
    cb => communityNotificationsStore.subscribe(() => cb()),
    () => communityNotificationsStore.getState(),
  );
  useEffect(() => {
    void communityNotificationsStore.load();
  }, []);
  return useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of unreadOf(state.data)) {
      if (n.type === 'message.created') {
        counts[n.payload.conversationId] = (counts[n.payload.conversationId] ?? 0) + 1;
      }
    }
    return counts;
  }, [state.data]);
}
