import { useCloudSave } from "./app/hooks/useCloud";
import { GameScreen } from "./app/screens/GameScreen";
import { StartScreen } from "./app/screens/StartScreen";
import { useGame } from "./app/useGame";

export default function App() {
  const app = useGame();
  useCloudSave();
  return app.game.started ? <GameScreen app={app} /> : <StartScreen app={app} />;
}
