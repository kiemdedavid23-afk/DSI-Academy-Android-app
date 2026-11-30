import React from 'react';
import Svg, {Path} from 'react-native-svg';
import {useTheme} from '../theme/ThemeProvider';
import {brandIconShapes, type BrandIconName} from './brandIconPaths';

type BrandIconProps = {
  name: BrandIconName;
  /** Taille en dp (défaut 16, comme font-size 1rem du site). */
  size?: number;
  /** Couleur de remplissage. Par défaut : couleur secondaire du texte du thème. */
  color?: string;
};

/**
 * Icône de marque pleine (réseaux sociaux). Décorative : cachée aux lecteurs
 * d'écran, le bouton qui la porte fournit le libellé d'accessibilité.
 * Le tracé garde ses proportions d'origine, centré dans un carré de `size`.
 */
export function BrandIcon({name, size = 16, color}: BrandIconProps) {
  const theme = useTheme();
  const fill = color ?? theme.colors.textSecondary;
  const shape = brandIconShapes[name];

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`${(shape.width - shape.height) / 2} 0 ${shape.height} ${shape.height}`}
      fill={fill}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Path d={shape.d} />
    </Svg>
  );
}
