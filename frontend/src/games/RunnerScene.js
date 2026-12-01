import Phaser from "phaser";
import { normalizeGameConfig } from "./gameConfig";

export default class RunnerScene extends Phaser.Scene {
  constructor() {
    super({ key: "RunnerScene" });
  }

  init(data) {
    this.cfg = normalizeGameConfig(data);
    this.score = 0;
    this.streak = 0;
    this.isGameOver = false;
    this.beatBestThisRun = false;
    this.obstacles = [];
    this.pickups = [];
    this.streaks = [];
    this.currentLane = 1;
    this.bobPhase = 0;
    this.bestScore = Number(localStorage.getItem("runner_best_score") || 0);
  }

  create() {
    const { width, height } = this.scale;
    const cfg = this.cfg;

    this.cameras.main.setBackgroundColor(cfg.backgroundColor);

    this.lanes = [height * 0.3, height * 0.55, height * 0.8];

    // Subtle lane guide lines + lane numbers for character
    const graphics = this.add.graphics();
    graphics.lineStyle(1, 0xffffff, 0.15);
    this.lanes.forEach((y, idx) => {
      graphics.lineBetween(40, y, width - 40, y);
      this.add
        .text(22, y, `${idx + 1}`, {
          fontSize: "12px",
          color: "#94a3b8",
        })
        .setOrigin(0.5);
    });

    // Speed lines for arcade momentum feel
    for (let s = 0; s < 10; s++) {
      const line = this.add.rectangle(
        Phaser.Math.Between(60, width - 40),
        Phaser.Math.Between(60, height - 60),
        Phaser.Math.Between(18, 42),
        2,
        0xffffff,
        0.14
      );
      this.streaks.push(line);
    }

    this.hudText = this.add.text(16, 14, "", {
      fontSize: "17px",
      color: "#ffffff",
    });
    this.updateHud();

    this.player = this.add
      .text(110, this.lanes[this.currentLane], cfg.playerEmoji, {
        fontSize: "40px",
        color: cfg.playerColor,
      })
      .setOrigin(0.5);

    this.input.keyboard.disableGlobalCapture();
    this.cursors = this.input.keyboard.createCursorKeys();
    this.restartKey = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.R,
      false
    );
    this.input.keyboard.clearCaptures();
    this.input.keyboard.removeCapture([
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.R,
    ]);

    this.elapsedSec = 0;
    const baseDiffMult =
      this.cfg.difficulty === "hard"
        ? 1.25
        : this.cfg.difficulty === "easy"
          ? 0.85
          : 1.0;
    this.difficultyBoost = baseDiffMult;
    this.speedMultiplier = baseDiffMult;

    this.spawnTimer = this.time.addEvent({
      delay: cfg.spawnDelay,
      loop: true,
      callback: () => {
        this.spawnObstacle();
        if (Math.random() < 0.25) {
          this.spawnPickup();
        }
      },
    });
  }

  getComboMultiplier() {
    if (this.streak >= 10) return 3;
    if (this.streak >= 5) return 2;
    return 1;
  }

  checkBestScore() {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem("runner_best_score", String(this.bestScore));
      if (!this.beatBestThisRun && this.bestScore > 0) {
        this.beatBestThisRun = true;
        this.spawnPopup(
          this.player.x,
          this.player.y - 46,
          "NEW BEST!",
          "#f472b6"
        );
      }
    }
  }

  updateHud() {
    const combo = this.getComboMultiplier();
    const hypeTag =
      combo === 3 ? "  [HYPER 3x!]" : combo === 2 ? "  [STREAK 2x!]" : "";
    this.hudText.setText(
      `Score: ${this.score}  |  Best: ${this.bestScore}  |  ${this.cfg.difficulty.toUpperCase()}${hypeTag}`
    );
  }

  spawnPopup(x, y, text, color = "#fde047") {
    const popup = this.add
      .text(x, y, text, {
        fontSize: "16px",
        fontStyle: "bold",
        color,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: popup,
      y: y - 34,
      alpha: 0,
      duration: 650,
      ease: "Cubic.easeOut",
      onComplete: () => popup.destroy(),
    });
  }

  switchLane(nextLane) {
    this.currentLane = Phaser.Math.Clamp(nextLane, 0, this.lanes.length - 1);
    this.tweens.killTweensOf(this.player);
    this.tweens.add({
      targets: this.player,
      y: this.lanes[this.currentLane],
      scaleX: 1.15,
      scaleY: 0.88,
      duration: 85,
      ease: "Quad.easeOut",
      onComplete: () => {
        this.tweens.add({
          targets: this.player,
          scaleX: 1,
          scaleY: 1,
          duration: 75,
        });
      },
    });
  }

  spawnObstacle() {
    if (this.isGameOver) return;

    const { width } = this.scale;
    const laneIndex = Phaser.Math.Between(0, this.lanes.length - 1);
    const y = this.lanes[laneIndex];

    const obstacle = this.add
      .text(width + 24, y, this.cfg.obstacleEmoji, {
        fontSize: "36px",
        color: this.cfg.obstacleColor,
      })
      .setOrigin(0.5);

    obstacle.setData("speed", this.cfg.obstacleSpeed * 1.15);
    this.obstacles.push(obstacle);
  }

  spawnPickup() {
    if (this.isGameOver) return;

    const { width } = this.scale;
    const laneIndex = Phaser.Math.Between(0, this.lanes.length - 1);
    const y = this.lanes[laneIndex];

    const star = this.add
      .text(width + 24, y, "⭐", {
        fontSize: "30px",
      })
      .setOrigin(0.5);

    star.setData("speed", this.cfg.obstacleSpeed * 0.95);
    this.pickups.push(star);
  }

  update(time, delta) {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === "INPUT" || tag === "TEXTAREA";

    if (this.isGameOver) {
      if (!isTyping && Phaser.Input.Keyboard.JustDown(this.restartKey)) {
        this.scene.restart(this.cfg);
      }
      return;
    }

    const safeDelta = delta || 16.67;
    this.elapsedSec += safeDelta / 1000;
    this.speedMultiplier = Math.min(
      2.5,
      this.difficultyBoost + this.elapsedSec * 0.025
    );

    const { width, height } = this.scale;

    // Scroll speed streaks
    for (const line of this.streaks) {
      line.x -= 6 * this.speedMultiplier;
      if (line.x < -40) {
        line.x = width + 20;
        line.y = Phaser.Math.Between(60, height - 60);
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
      this.switchLane(this.currentLane - 1);
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
      this.switchLane(this.currentLane + 1);
    }

    const playerRamp = 1 + (this.speedMultiplier - this.difficultyBoost) * 0.35;
    const moveStep = this.cfg.playerSpeed * 1.25 * playerRamp;

    let movingHorizontally = false;
    if (this.cursors.left.isDown) {
      this.player.x = Math.max(40, this.player.x - moveStep);
      movingHorizontally = true;
    } else if (this.cursors.right.isDown) {
      this.player.x = Math.min(width - 40, this.player.x + moveStep);
      movingHorizontally = true;
    }

    // Subtle running cadence bob when not mid-lane-tween
    this.bobPhase += (safeDelta / 1000) * (movingHorizontally ? 15 : 8);
    if (!this.tweens.isTweening(this.player)) {
      this.player.y =
        this.lanes[this.currentLane] +
        Math.sin(this.bobPhase) * (movingHorizontally ? 3 : 1.5);
    }

    const playerBounds = this.player.getBounds();

    // Update bonus star pickups
    for (let j = this.pickups.length - 1; j >= 0; j--) {
      const star = this.pickups[j];
      star.x -= star.getData("speed") * this.speedMultiplier;

      if (
        Phaser.Geom.Intersects.RectangleToRectangle(
          playerBounds,
          star.getBounds()
        )
      ) {
        const bonusPts = this.cfg.pointsPerEvent * 2;
        this.score += bonusPts;
        this.checkBestScore();
        this.spawnPopup(star.x, star.y, `+${bonusPts} ⭐`, "#fde047");
        this.updateHud();
        star.destroy();
        this.pickups.splice(j, 1);
        continue;
      }

      if (star.x < -30) {
        star.destroy();
        this.pickups.splice(j, 1);
      }
    }

    // Update oncoming obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= obs.getData("speed") * this.speedMultiplier;

      if (
        Phaser.Geom.Intersects.RectangleToRectangle(
          playerBounds,
          obs.getBounds()
        )
      ) {
        this.handleGameOver();
        return;
      }

      if (obs.x < -30) {
        const prevCombo = this.getComboMultiplier();
        const gained = this.cfg.pointsPerEvent * prevCombo;
        this.streak += 1;
        this.score += gained;
        this.checkBestScore();
        const nextCombo = this.getComboMultiplier();
        if (nextCombo > prevCombo) {
          this.spawnPopup(
            this.player.x,
            this.player.y - 44,
            `${nextCombo}x STREAK!`,
            "#fb923c"
          );
        }
        this.spawnPopup(obs.x + 48, obs.y - 16, `+${gained}`, "#86efac");
        this.updateHud();
        obs.destroy();
        this.obstacles.splice(i, 1);
      }
    }
  }

  handleGameOver() {
    this.isGameOver = true;
    this.streak = 0;
    if (this.spawnTimer) this.spawnTimer.remove(false);
    this.cameras.main.shake(180, 0.012);
    this.checkBestScore();

    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2 - 28, "Game Over", {
        fontSize: "44px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        height / 2 + 18,
        `Score: ${this.score}  |  Best: ${this.bestScore}`,
        {
          fontSize: "20px",
          color: "#fde047",
        }
      )
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 + 50, "Press R to Restart", {
        fontSize: "17px",
        color: "#e5e7eb",
      })
      .setOrigin(0.5);
  }
}