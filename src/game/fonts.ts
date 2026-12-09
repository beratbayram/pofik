/** Family name registered by @fontsource-variable/baloo-2. */
export const GAME_FONT = 'Baloo 2 Variable'

/** Covers the latin and latin-ext files, so Turkish letters are ready too. */
const SAMPLE = 'Aa ğĞİşŞ'

/** Pixi renders text to canvas, so the font must be ready before the first Text is drawn. */
export async function loadGameFont() {
  try {
    await Promise.all([
      document.fonts.load(`700 32px "${GAME_FONT}"`, SAMPLE),
      document.fonts.load(`600 20px "${GAME_FONT}"`, SAMPLE),
    ])
  } catch {
    // Falls back to the system font; the game still works.
  }
}
