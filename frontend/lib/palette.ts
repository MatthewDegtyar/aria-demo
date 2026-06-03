/* Shared moving palette: the bg gradient mutates drift1/drift2 each frame;
   the heart's env-map and fill lights read from the same object so the
   chrome reflects the same colours that are moving across the backdrop.
   Module-level singleton — both client components import this. */

export type RGB = [number, number, number]

export const palette: {
  base: RGB
  drift1: RGB
  drift2: RGB
} = {
  base: [150, 28, 58],
  drift1: [120, 110, 200],
  drift2: [90, 150, 200],
}
