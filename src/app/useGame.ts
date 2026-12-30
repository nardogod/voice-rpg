import { useWonders } from "./hooks/useWonders";
import { useActions } from "./hooks/useActions";
import { useCommands } from "./hooks/useCommands";
import { useControls } from "./hooks/useControls";
import { useCrawlGroup } from "./hooks/useCrawlGroup";
import { useFeedback } from "./hooks/useFeedback";
import { useTraining } from "./hooks/useTraining";
import { useFlaying, useGathering } from "./hooks/useGathering";
import { useGameLoop } from "./hooks/useGameLoop";
import { useGameState } from "./hooks/useGameState";
import { useMicrophone } from "./hooks/useMicrophone";
import { useMonsterLife } from "./hooks/useMonsterLife";
import { useBattle } from "./hooks/useBattle";
import { useMouse } from "./hooks/useMouse";
import { useOnline } from "./hooks/useOnline";
import { useParty } from "./hooks/useParty";
import { useSharedWorld } from "./hooks/useSharedWorld";
import { useScene } from "./hooks/useScene";
import { useTrade } from "./hooks/useTrade";
import { useWalking } from "./hooks/useWalking";
import { useWindows } from "./hooks/useWindows";

/** The whole game in the order its parts build on each other. Each hook only sees the ones above it. */
export function useGame() {
  const state = useGameState();
  const loop = useGameLoop(state);
  const feedback = { ...state, ...loop, ...useFeedback(state) };
  useOnline(feedback);
  useGathering(feedback);
  useTraining(feedback);
  const shared = { ...feedback, ...useSharedWorld(feedback) };
  useWonders(shared);
  const life = { ...shared, ...useMonsterLife(shared) };
  const monster = { ...life, ...useBattle(life) };
  const actions = { ...monster, ...useActions(monster) };
  useCrawlGroup(actions);
  useFlaying(actions);
  const walking = { ...actions, ...useWalking(actions) };
  const party = { ...walking, ...useParty(walking) };
  const trade = { ...party, ...useTrade(party) };
  const windows = { ...trade, ...useWindows(trade) };
  const commands = { ...windows, ...useCommands(windows) };
  const microphone = { ...commands, ...useMicrophone(commands) };
  useControls(microphone);
  return { ...microphone, ...useScene(microphone), ...useMouse(microphone) };
}

export type App = ReturnType<typeof useGame>;
