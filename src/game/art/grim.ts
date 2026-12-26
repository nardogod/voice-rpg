import { isRoom, isTurned, zoneAt } from "../content/data";

/** Where the land wears the grim look. For now, only the first city. */
export const isGloomy = (x: number, y: number): boolean => !isTurned(y) && !isRoom(y) && zoneAt(Math.round(x), Math.round(y)) === "village";
