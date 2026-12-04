import { config } from './config.js';
import { field } from './fields.js';

export class LakeScene {
  constructor(imageUrl = config.scene.image) {
    this.imageUrl = imageUrl;
    this.poster = new Image();
    this.composite = field();
  }

  load(ready, failed) {
    this.poster.onload = () => {
      const scale = Math.min(1, 1440 / this.poster.naturalWidth);
      this.composite.canvas.width = Math.round(this.poster.naturalWidth * scale);
      this.composite.canvas.height = Math.round(this.poster.naturalHeight * scale);
      ready();
    };
    this.poster.onerror = failed;
    this.poster.src = this.imageUrl;
  }

  setView() {}

  frame(dt, first = false) {
    if (!first) return null;
    const { ctx, canvas } = this.composite;
    ctx.drawImage(this.poster, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  dispose() {
    this.poster.onload = this.poster.onerror = null;
  }
}
