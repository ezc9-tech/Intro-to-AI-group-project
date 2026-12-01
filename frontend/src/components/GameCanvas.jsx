import { useEffect, useRef } from "react";
import Phaser from "phaser";
import DodgeScene from "../games/DodgeScene";
import RunnerScene from "../games/RunnerScene";
import { normalizeGameConfig } from "../games/gameConfig";

export default function GameCanvas({ config, prompt = "" }) {
  const parentRef = useRef(null);

  useEffect(() => {
    if (!parentRef.current) return;

    const rawInput =
      typeof config === "string"
        ? { prompt: config }
        : {
            ...(config || {}),
            prompt: config?.prompt ?? prompt ?? "",
          };

    const normalized = normalizeGameConfig(rawInput);
    const activeSceneKey =
      normalized.template === "runner" ? "RunnerScene" : "DodgeScene";
    const inactiveSceneKey =
      activeSceneKey === "RunnerScene" ? "DodgeScene" : "RunnerScene";

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      width: 800,
      height: 600,
      parent: parentRef.current,
      backgroundColor: normalized.backgroundColor,
      input: {
        keyboard: {
          preventDefault: false,
        },
      },
      scene: [DodgeScene, RunnerScene],
    });

    game.events.once("ready", () => {
      if (game.scene.isActive(inactiveSceneKey)) {
        game.scene.stop(inactiveSceneKey);
      }
      game.scene.start(activeSceneKey, normalized);
    });

    return () => {
      game.destroy(true);
    };
  }, [config, prompt]);

  return <div ref={parentRef} />;
}