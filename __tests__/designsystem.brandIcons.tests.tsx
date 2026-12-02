import React from 'react';
import Svg, {Path} from 'react-native-svg';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import {
  BrandIcon,
  BRAND_ICON_NAMES,
  brandIconShapes,
  isBrandIconName,
  ThemeProvider,
  darkColors,
  lightColors,
  themePreferences,
} from '@shared/designsystem';

const mounted: ReactTestRenderer[] = [];

async function render(ui: React.ReactElement, mode: 'light' | 'dark' = 'light') {
  themePreferences.reset();
  themePreferences.setTheme(mode);
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<ThemeProvider>{ui}</ThemeProvider>);
  });
  mounted.push(renderer);
  return renderer;
}

// Chaque rendu est démonté : sinon les anciens ThemeProvider restent abonnés aux
// préférences de thème et se mettent tous à jour hors act() au rendu suivant.
afterEach(async () => {
  await act(async () => {
    mounted.splice(0).forEach(r => r.unmount());
  });
});

describe('icônes de marques (réseaux sociaux)', () => {
  it('contient exactement les quatre réseaux du site', () => {
    expect([...BRAND_ICON_NAMES].sort()).toEqual(
      ['facebook', 'telegram', 'tiktok', 'whatsapp'],
    );
  });

  it('chaque tracé a des dimensions et un chemin, sans couleur en dur', () => {
    for (const name of BRAND_ICON_NAMES) {
      const shape = brandIconShapes[name];
      expect(shape.width).toBeGreaterThan(0);
      expect(shape.height).toBeGreaterThan(0);
      expect(shape.d.length).toBeGreaterThan(20);
      expect(JSON.stringify(shape)).not.toMatch(/#[0-9a-fA-F]{3,8}|rgb|currentColor/);
    }
  });

  it('reconnaît seulement les identifiants connus', () => {
    expect(isBrandIconName('facebook')).toBe(true);
    expect(isBrandIconName('telegram')).toBe(true);
    expect(isBrandIconName('instagram')).toBe(false);
    expect(isBrandIconName('toString')).toBe(false);
  });

  it('couleur par défaut : texte secondaire du thème, clair puis sombre', async () => {
    const light = await render(<BrandIcon name="facebook" />);
    expect(light.root.findByType(Svg).props.fill).toBe(lightColors.textSecondary);
    const dark = await render(<BrandIcon name="facebook" />, 'dark');
    expect(dark.root.findByType(Svg).props.fill).toBe(darkColors.textSecondary);
  });

  it('taille par défaut 16, couleur et taille en props', async () => {
    const def = await render(<BrandIcon name="tiktok" />);
    expect(def.root.findByType(Svg).props.width).toBe(16);
    const custom = await render(<BrandIcon name="tiktok" size={24} color="#123456" />);
    const props = custom.root.findByType(Svg).props;
    expect(props.width).toBe(24);
    expect(props.height).toBe(24);
    expect(props.fill).toBe('#123456');
  });

  it('centre le tracé dans un carré (viewBox carré)', async () => {
    const fb = await render(<BrandIcon name="facebook" />);
    expect(fb.root.findByType(Svg).props.viewBox).toBe('-96 0 512 512');
    const tg = await render(<BrandIcon name="telegram" />);
    expect(tg.root.findByType(Svg).props.viewBox).toBe('0 0 512 512');
  });

  it('caché aux lecteurs d\'écran et rend le chemin du réseau', async () => {
    const r = await render(<BrandIcon name="whatsapp" />);
    expect(r.root.findByType(Svg).props.importantForAccessibility).toBe('no-hide-descendants');
    expect(r.root.findByType(Path).props.d).toBe(brandIconShapes.whatsapp.d);
  });

  it('rend les quatre icônes sans erreur', async () => {
    for (const name of BRAND_ICON_NAMES) {
      const r = await render(<BrandIcon name={name} />);
      expect(r.toJSON()).not.toBeNull();
      await act(async () => {
        r.unmount();
      });
    }
  });
});
