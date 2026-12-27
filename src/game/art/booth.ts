/** The pictures of bodies come with the scene, and only when somebody asks for one. */
type Booth = typeof import("../art3d/photo");
export const booth: { current: Booth | null } = { current: null };
let coming: Promise<Booth> | null = null;
export function openBooth(): Promise<Booth> {
  coming ??= import("../art3d/photo").then(async (found) => { await (await import("../art3d/models")).loadModels(); booth.current = found; return found; }).catch((error) => { coming = null; throw error; });
  return coming;
}
