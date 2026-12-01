/**
 * Petites icônes dessinées en SVG pour la page Profil (appareil photo, téléchargement,
 * trois points). Elles n'existent pas dans le jeu d'icônes partagé.
 */

import React from 'react';
import Svg, {Circle, Path} from 'react-native-svg';

type P = {size?: number; color: string};

export function CameraGlyph({size = 20, color}: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2a1 1 0 0 0 .8-.4l.9-1.2A1 1 0 0 1 10.2 4h3.6a1 1 0 0 1 .8.4l.9 1.2a1 1 0 0 0 .8.4h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={12.5} r={3.2} stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}

export function DownloadGlyph({size = 24, color}: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4v10m0 0-4-4m4 4 4-4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5 15v2.5A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function DotsGlyph({size = 22, color}: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx={12} cy={5} r={2} />
      <Circle cx={12} cy={12} r={2} />
      <Circle cx={12} cy={19} r={2} />
    </Svg>
  );
}
