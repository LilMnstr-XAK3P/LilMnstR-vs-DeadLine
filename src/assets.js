import { ASSET_MANIFEST } from './constants.js';

export class AssetLoader {
  constructor() {
    this.sprites = {};
    this.loadedCount = 0;
    this.totalCount = 0;
    this.failed = [];
  }

  async loadAll(onProgress) {
    const tasks = [];
    for (const [group, paths] of Object.entries(ASSET_MANIFEST)) {
      this.sprites[group] = new Array(paths.length);
      this.totalCount += paths.length;
      paths.forEach((src, index) => {
        tasks.push(
          this._loadImage(src).then((img) => {
            this.sprites[group][index] = img;
            this.loadedCount++;
            if (onProgress) {
              onProgress(this.loadedCount, this.totalCount, src);
            }
          })
        );
      });
    }
    await Promise.all(tasks);
    if (this.failed.length > 0) {
      throw new Error(`Failed to load assets: ${this.failed.join(', ')}`);
    }
    return this.sprites;
  }

  _loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        this.failed.push(src);
        reject(new Error(`Broken asset: ${src}`));
      };
      img.src = src;
    });
  }
}
