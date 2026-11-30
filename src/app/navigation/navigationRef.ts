/** Référence de navigation pour agir hors d'un écran (ouverture depuis une notification). R-NAV : ici seulement. */

import {createNavigationContainerRef} from '@react-navigation/native';
import type {MemberTabParamList} from './MemberTabs';

export const navigationRef = createNavigationContainerRef<MemberTabParamList>();
