import { useEffect, useRef } from "react";
import Phaser from "phaser";
import DodgeScene from "../games/DodgeScene";
import RunnerScene from "../games/RunnerScene";
import { normalizeGameConfig } from "../games/gameConfig";

export default function GameCanvas({ config }) {
  const parentRef = useRef(null);

  useEffect(() => {
    if (!parentRef.current) return;

    const normalized = normalizeGameConfig(config);
    const activeSceneKey =
      normalized.template === "runner" ? "RunnerScene" : "DodgeScene";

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
      if (activeSceneKey !== "DodgeScene") {
        game.scene.stop("DodgeScene");
      }
      game.scene.start(activeSceneKey, normalized);
    });

    return () => {
      game.destroy(true);
    };
  }, [config]);

  return <div ref={parentRef} />;
}