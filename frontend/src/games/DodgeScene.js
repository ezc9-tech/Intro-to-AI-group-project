import Phaser from "phaser";
import { normalizeGameConfig } from "./gameConfig";

export default class DodgeScene extends Phaser.Scene {
  constructor() {
    super({ key: "DodgeScene" });
  }

  init(data) {
    this.cfg = normalizeGameConfig(data);
    this.score = 0;
    this.streak = 0;
    this.isGameOver = false;
    this.beatBestThisRun = false;
    this.obstacles = [];
    this.pickups = [];
    this.sparkles = [];
    this.bobPhase = 0;
    this.bestScore = Number(localStorage.getItem("dodge_best_score") || 0);
  }

  create() {
    const { width, height } = this.scale;
    const cfg = this.cfg;

    this.cameras.main.setBackgroundColor(cfg.backgroundColor);

    // Subtle ambient background specks for depth and character
    for (let i = 0; i < 14; i++) {
      const speck = this.add.circle(
        Phaser.Math.Between(20, width - 20),
        Phaser.Math.Between(20, height - 20),
        Phaser.Math.Between(1.5, 3),
        0xffffff,
        0.12
      );
      speck.setData("fallSpeed", Phaser.Math.FloatBetween(0.4, 1.1));
      this.sparkles.push(speck);
    }

    this.hudText = this.add.text(16, 14, "", {
      fontSize: "17px",
      color: "#ffffff",
    });
    this.updateHud();

    this.player = this.add
      .text(width / 2, height - 56, cfg.playerEmoji, {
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
      localStorage.setItem("dodge_best_score", String(this.bestScore));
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

  pulsePlayer(scaleX = 1.18, scaleY = 0.86) {
    this.tweens.killTweensOf(this.player);
    this.player.setScale(scaleX, scaleY);
    this.tweens.add({
      targets: this.player,
      scaleX: 1,
      scaleY: 1,
      duration: 130,
      ease: "Back.easeOut",
    });
  }

  spawnObstacle() {
    if (this.isGameOver) return;

    const { width } = this.scale;
    const margin = 34;
    const x = Phaser.Math.Between(margin, Math.max(margin + 1, width - margin));
    const drift =
      this.speedMultiplier >= 1.25
        ? Phaser.Math.FloatBetween(-1.2, 1.2)
        : 0;

    const obstacle = this.add
      .text(x, -24, this.cfg.obstacleEmoji, {
        fontSize: "36px",
        color: this.cfg.obstacleColor,
      })
      .setOrigin(0.5);

    obstacle.setData("speed", this.cfg.obstacleSpeed * 1.15);
    obstacle.setData("drift", drift);
    obstacle.setData("nearMissAwarded", false);
    this.obstacles.push(obstacle);
  }

  spawnPickup() {
    if (this.isGameOver) return;

    const { width } = this.scale;
    const margin = 40;
    const x = Phaser.Math.Between(margin, Math.max(margin + 1, width - margin));

    const star = this.add
      .text(x, -24, "⭐", {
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

    // Ambient background drift
    for (const speck of this.sparkles) {
      speck.y += speck.getData("fallSpeed") * this.speedMultiplier;
      if (speck.y > height + 10) {
        speck.y = -10;
        speck.x = Phaser.Math.Between(20, width - 20);
      }
    }

    const playerRamp = 1 + (this.speedMultiplier - this.difficultyBoost) * 0.35;
    const moveStep = this.cfg.playerSpeed * 1.25 * playerRamp;

    let dx = 0;
    if (this.cursors.left.isDown) dx -= moveStep;
    if (this.cursors.right.isDown) dx += moveStep;

    const halfPlayerW = (this.player.width || 40) / 2;
    this.player.x = Phaser.Math.Clamp(
      this.player.x + dx,
      halfPlayerW + 12,
      width - halfPlayerW - 12
    );

    // Subtle idle/movement life on the character
    this.bobPhase += (safeDelta / 1000) * (dx !== 0 ? 14 : 6);
    const baseY = height - 56;
    this.player.y = baseY + Math.sin(this.bobPhase) * (dx !== 0 ? 3 : 1.5);
    this.player.angle = Phaser.Math.Clamp(dx * 1.8, -14, 14);

    const playerBounds = this.player.getBounds();

    // Update bonus star pickups
    for (let j = this.pickups.length - 1; j >= 0; j--) {
      const star = this.pickups[j];
      star.y += star.getData("speed") * this.speedMultiplier;

      if (
        Phaser.Geom.Intersects.RectangleToRectangle(
          playerBounds,
          star.getBounds()
        )
      ) {
        const bonusPts = this.cfg.pointsPerEvent * 2;
        this.score += bonusPts;
        this.checkBestScore();
        this.pulsePlayer(1.22, 1.22);
        this.spawnPopup(star.x, star.y, `+${bonusPts} ⭐`, "#fde047");
        this.updateHud();
        star.destroy();
        this.pickups.splice(j, 1);
        continue;
      }

      if (star.y > height + 30) {
        star.destroy();
        this.pickups.splice(j, 1);
      }
    }

    // Update falling obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.y += obs.getData("speed") * this.speedMultiplier;
      obs.x = Phaser.Math.Clamp(
        obs.x + obs.getData("drift") * this.speedMultiplier,
        28,
        width - 28
      );

      const obsBounds = obs.getBounds();
      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, obsBounds)) {
        this.handleGameOver();
        return;
      }

      if (
        !obs.getData("nearMissAwarded") &&
        Math.abs(obs.y - this.player.y) < 28 &&
        Math.abs(obs.x - this.player.x) < 62
      ) {
        obs.setData("nearMissAwarded", true);
        this.score += 5;
        this.checkBestScore();
        this.pulsePlayer(0.86, 1.16);
        this.spawnPopup(this.player.x, this.player.y - 28, "CLOSE +5", "#38bdf8");
        this.updateHud();
      }

      if (obs.y > height + 30) {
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
        this.spawnPopup(obs.x, height - 24, `+${gained}`, "#86efac");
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