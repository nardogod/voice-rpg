import { useSyncExternalStore } from "react";
import { useCloudSave } from "./app/hooks/useCloud";
import { GameScreen } from "./app/screens/GameScreen";
import { StartScreen } from "./app/screens/StartScreen";
import { TabTaken } from "./app/screens/TabTaken";
import { ownsTab, watchTab } from "./game/player/tab";
import { useGame } from "./app/useGame";

export default function App() {
  // The game leaves the page whole, with its microphone, its timers and its place in the world.
  return useSyncExternalStore(watchTab, ownsTab) ? <Game /> : <TabTaken />;
}

function Game() {
  const app = useGame();
  useCloudSave();
  return app.game.started ? <GameScreen app={app} /> : <StartScreen app={app} />;
}
