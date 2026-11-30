import Phaser from "phaser";
import { normalizeGameConfig } from "./gameConfig";

export default class DodgeScene extends Phaser.Scene {
  constructor() {
    super({ key: "DodgeScene" });
  }

  init(data) {
    this.cfg = normalizeGameConfig(data);
    this.score = 0;
    this.isGameOver = false;
    this.obstacles = [];
  }

  create() {
    const { width, height } = this.scale;
    const cfg = this.cfg;

    this.cameras.main.setBackgroundColor(cfg.backgroundColor);

    this.hudText = this.add.text(16, 14, "", {
      fontSize: "18px",
      color: "#ffffff",
    });
    this.updateHud();

    this.player = this.add
      .text(width / 2, height - 56, cfg.playerEmoji, {
        fontSize: "40px",
        color: cfg.playerColor,
      })
      .setOrigin(0.5);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

    this.spawnTimer = this.time.addEvent({
      delay: cfg.spawnDelay,
      loop: true,
      callback: () => this.spawnObstacle(),
    });
  }

  updateHud() {
    this.hudText.setText(
      `Score: ${this.score}   |   Difficulty: ${this.cfg.difficulty.toUpperCase()}`
    );
  }

  spawnObstacle() {
    if (this.isGameOver) return;

    const { width } = this.scale;
    const margin = 32;
    const x = Phaser.Math.Between(margin, Math.max(margin + 1, width - margin));

    const obstacle = this.add
      .text(x, -24, this.cfg.obstacleEmoji, {
        fontSize: "36px",
        color: this.cfg.obstacleColor,
      })
      .setOrigin(0.5);

    obstacle.setData("speed", this.cfg.obstacleSpeed * 1.15);
    this.obstacles.push(obstacle);
  }

  update() {
    if (this.isGameOver) {
      if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
        this.scene.restart(this.cfg);
      }
      return;
    }

    const { width, height } = this.scale;
    const moveStep = this.cfg.playerSpeed * 1.25;

    let dx = 0;
    if (this.cursors.left.isDown) dx -= moveStep;
    if (this.cursors.right.isDown) dx += moveStep;

    const halfPlayerW = (this.player.width || 40) / 2;
    this.player.x = Phaser.Math.Clamp(
      this.player.x + dx,
      halfPlayerW + 12,
      width - halfPlayerW - 12
    );

    const playerBounds = this.player.getBounds();

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.y += obs.getData("speed");

      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, obs.getBounds())) {
        this.handleGameOver();
        return;
      }

      if (obs.y > height + 30) {
        obs.destroy();
        this.obstacles.splice(i, 1);
        this.score += this.cfg.pointsPerEvent;
        this.updateHud();
      }
    }
  }

  handleGameOver() {
    this.isGameOver = true;
    if (this.spawnTimer) this.spawnTimer.remove(false);

    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2 - 20, "Game Over", {
        fontSize: "44px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        height / 2 + 26,
        `Score: ${this.score} — Press R to Restart`,
        {
          fontSize: "18px",
          color: "#e5e7eb",
        }
      )
      .setOrigin(0.5);
  }
}