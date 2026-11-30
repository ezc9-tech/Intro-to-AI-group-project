import Phaser from "phaser";
import { normalizeGameConfig } from "./gameConfig";

export default class RunnerScene extends Phaser.Scene {
  constructor() {
    super({ key: "RunnerScene" });
  }

  init(data) {
    this.cfg = normalizeGameConfig(data);
    this.score = 0;
    this.isGameOver = false;
    this.obstacles = [];
    this.currentLane = 1; // 0 = top, 1 = middle, 2 = bottom
  }

  create() {
    const { width, height } = this.scale;
    const cfg = this.cfg;

    this.cameras.main.setBackgroundColor(cfg.backgroundColor);

    this.lanes = [height * 0.3, height * 0.55, height * 0.8];

    // Subtle lane guide lines
    const graphics = this.add.graphics();
    graphics.lineStyle(1, 0xffffff, 0.15);
    this.lanes.forEach((y) => {
      graphics.lineBetween(40, y, width - 40, y);
    });

    this.hudText = this.add.text(16, 14, "", {
      fontSize: "18px",
      color: "#ffffff",
    });
    this.updateHud();

    this.player = this.add
      .text(110, this.lanes[this.currentLane], cfg.playerEmoji, {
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
    const laneIndex = Phaser.Math.Between(0, this.lanes.length - 1);

    const obstacle = this.add
      .text(width + 24, this.lanes[laneIndex], this.cfg.obstacleEmoji, {
        fontSize: "36px",
        color: this.cfg.obstacleColor,
      })
      .setOrigin(0.5);

    obstacle.setData("speed", this.cfg.obstacleSpeed * 1.3);
    this.obstacles.push(obstacle);
  }

  update() {
    if (this.isGameOver) {
      if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
        this.scene.restart(this.cfg);
      }
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
      this.currentLane = Math.max(0, this.currentLane - 1);
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
      this.currentLane = Math.min(this.lanes.length - 1, this.currentLane + 1);
    }

    const targetY = this.lanes[this.currentLane];
    const lerpSpeed = Math.min(0.45, this.cfg.playerSpeed * 0.04);
    this.player.y = Phaser.Math.Linear(this.player.y, targetY, lerpSpeed);

    const playerBounds = this.player.getBounds();

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= obs.getData("speed");

      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, obs.getBounds())) {
        this.handleGameOver();
        return;
      }

      if (obs.x < -30) {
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