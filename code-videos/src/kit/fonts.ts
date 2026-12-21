// Load the brand fonts before any scene draws (call with top-level await in the project file),
// otherwise the first frames render in a fallback serif. Files live in public/fonts (OFL).
import {FONTS} from './theme';

const FILES: [family: string, file: string, descriptors?: FontFaceDescriptors][] = [
  [FONTS.tape, '/fonts/BarlowCondensed-Black.ttf', {weight: '900'}],
  [FONTS.tape, '/fonts/BarlowCondensed-ExtraBold.ttf', {weight: '800'}],
  [FONTS.tape, '/fonts/BarlowCondensed-SemiBold.ttf', {weight: '600'}],
  [FONTS.display, '/fonts/BricolageGrotesque-VF.ttf', {weight: '200 800', stretch: '75% 100%'}],
  [FONTS.hand, '/fonts/Caveat-VF.ttf', {weight: '400 700'}],
];

let loaded: Promise<void> | null = null;

export function loadFonts(): Promise<void> {
  loaded ??= (async () => {
    await Promise.all(
      FILES.map(async ([family, url, desc]) => {
        const face = new FontFace(family, `url(${url})`, desc);
        await face.load();
        document.fonts.add(face);
      }),
    );
    // System font (installed in ~/Library/Fonts): ask the browser to resolve it now.
    await Promise.all(
      ['400', '700', '800'].map(w => document.fonts.load(`${w} 40px "${FONTS.mono}"`)),
    );
  })();
  return loaded;
}
