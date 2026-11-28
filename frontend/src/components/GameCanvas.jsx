import {useEffect, useRef} from "react";
import Phaser from "phaser";

export default function GameCanvas({ config }) {
  const parentRef = useRef(null);

  useEffect(() => {
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      width: 800,
      height: 600,
      parent: parentRef.current,
      backgroundColor: config.backgroundColor,
      scene: {
        create() {
          this.player = this.add.text(400, 560, config.playerEmoji, { fontSize: "40px" }).setOrigin(0.5);
          this.obstacles = [];
          this.score = 0;
          this.over = false;
          this.cursors = this.input.keyboard.createCursorKeys();
          this.scoreText = this.add.text(10, 10, "Score: 0", { color: "#ffffff" });
          this.time.addEvent({
            delay: config.spawnDelay,
            loop: true,
            callback: () => {
              if (this.over) return;
              const x = Phaser.Math.Between(20, 780);
              this.obstacles.push(this.add.text(x, -20, config.obstacleEmoji, { fontSize: "40px" }).setOrigin(0.5));
            },
          });
        },
        update() {
          if (this.over) return;
          if (this.cursors.left.isDown) this.player.x -= config.playerSpeed;
          if (this.cursors.right.isDown) this.player.x += config.playerSpeed;
          this.player.x = Phaser.Math.Clamp(this.player.x, 20, 780);

          const playerBounds = this.player.getBounds();
          this.obstacles = this.obstacles.filter((o) => {
            o.y += config.obstacleSpeed;
            if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, o.getBounds())) {
              this.over = true;
              this.add.text(300, 280, "Game Over", { color: "#ffffff", fontSize: "48px" });
            }
            if (o.y > 620) {
              o.destroy();
              this.score += 1;
              this.scoreText.setText(`Score: ${this.score}`);
              return false;
            }
            return true;
          });
        },
      },
    });

    return () => game.destroy(true);
  }, [config]);

  return <div ref={parentRef} />;
}