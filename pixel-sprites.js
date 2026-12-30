/* ============================================================================
   HIGH-DENSITY KAIROSOFT 2.5D DIMETRIC (2:1) PIXEL ART ENGINE (v3 HD)
   - Native 576x360 pixel stage -> 2x integer nearest-neighbor 1152x720 canvas
   - 64x32 modular isometric floor tiles (HALF_W = 32, HALF_H = 16)
   - 84x92 high-detail multi-prop room modules with colored selective outlines
   ============================================================================ */
(function () {
  'use strict';

  function toRgb(col) {
    if (Array.isArray(col)) return col;
    const s = String(col || '#000000');
    const clean = s.charAt(0) === '#' ? s.slice(1) : s;
    const v = parseInt(clean, 16) || 0;
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function shadeRgb(col, delta) {
    const rgb = toRgb(col);
    return [
      Math.max(0, Math.min(255, rgb[0] + delta)),
      Math.max(0, Math.min(255, rgb[1] + delta)),
      Math.max(0, Math.min(255, rgb[2] + delta))
    ];
  }

  class PixelSurface {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.canvas = document.createElement('canvas');
      this.canvas.width = w;
      this.canvas.height = h;
      this.ctx = this.canvas.getContext('2d');
      this.imgData = this.ctx.createImageData(w, h);
      this.data = this.imgData.data;
    }

    set(x, y, col, a = 255) {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
      const rgb = toRgb(col);
      const o = (iy * this.w + ix) * 4;
      this.data[o] = rgb[0];
      this.data[o + 1] = rgb[1];
      this.data[o + 2] = rgb[2];
      this.data[o + 3] = a;
    }

    getRgb(x, y) {
      if (x < 0 || x >= this.w || y < 0 || y >= this.h) return null;
      const o = (y * this.w + x) * 4;
      if (this.data[o + 3] === 0) return null;
      return [this.data[o], this.data[o + 1], this.data[o + 2]];
    }

    isOpaque(x, y) {
      if (x < 0 || x >= this.w || y < 0 || y >= this.h) return false;
      return this.data[(y * this.w + x) * 4 + 3] > 0;
    }

    rect(x, y, rw, rh, col) {
      const rgb = toRgb(col);
      for (let dy = 0; dy < rh; dy++) {
        for (let dx = 0; dx < rw; dx++) {
          this.set(x + dx, y + dy, rgb);
        }
      }
    }

    hline(x, y, len, col) {
      this.rect(x, y, len, 1, col);
    }

    vline(x, y, len, col) {
      this.rect(x, y, 1, len, col);
    }

    isoMat(fx, fy, wL, wR, fillCol, borderCol, innerGridCol) {
      const fillC = toRgb(fillCol);
      const bordC = borderCol ? toRgb(borderCol) : shadeRgb(fillC, -32);
      const gridC = innerGridCol ? toRgb(innerGridCol) : null;
      const maxUp = ((wL + wR) >> 1) + 2;
      for (let dy = 0; dy <= maxUp; dy++) {
        for (let dx = -wL; dx <= wR; dx++) {
          const u2 = 2 * dy + dx;
          const v2 = 2 * dy - dx;
          if (u2 >= 0 && u2 <= 2 * wR && v2 >= 0 && v2 <= 2 * wL) {
            const onEdge = u2 <= 1 || u2 >= 2 * wR - 1 || v2 <= 1 || v2 >= 2 * wL - 1;
            let c = onEdge ? bordC : fillC;
            if (!onEdge && gridC && (u2 % 12 === 0 || v2 % 12 === 0)) c = gridC;
            this.set(fx + dx, fy - dy, c);
          }
        }
      }
    }

    isoBox(fx, fy, wL, wR, h, topCol, leftCol, rightCol, hiCol) {
      const topC = toRgb(topCol);
      const leftC = toRgb(leftCol);
      const rightC = toRgb(rightCol);
      const hiC = hiCol ? toRgb(hiCol) : shadeRgb(topC, 24);
      const cornerC = shadeRgb(rightC, -22);

      if (h > 0) {
        for (let dx = 1; dx <= wL; dx++) {
          const x = fx - dx;
          const yBot = fy - (dx >> 1);
          const yTop = yBot - h;
          for (let y = yTop; y <= yBot; y++) {
            const c = (y === yTop) ? hiC : (dx === wL ? cornerC : leftC);
            this.set(x, y, c);
          }
        }
        for (let dx = 0; dx <= wR; dx++) {
          const x = fx + dx;
          const yBot = fy - (dx >> 1);
          const yTop = yBot - h;
          for (let y = yTop; y <= yBot; y++) {
            const c = (y === yTop) ? hiC : ((dx === 0 || dx === wR) ? cornerC : rightC);
            this.set(x, y, c);
          }
        }
      }

      const topFrontY = fy - h;
      const maxUp = ((wL + wR) >> 1) + 2;
      for (let dy = 0; dy <= maxUp; dy++) {
        for (let dx = -wL; dx <= wR; dx++) {
          const u2 = 2 * dy + dx;
          const v2 = 2 * dy - dx;
          if (u2 >= 0 && u2 <= 2 * wR && v2 >= 0 && v2 <= 2 * wL) {
            const frontBevel = u2 <= 1 || v2 <= 1;
            this.set(fx + dx, topFrontY - dy, frontBevel ? hiC : topC);
          }
        }
      }
    }

    isoTiledRoof(fx, fy, wL, wR, layers, mainCol, darkCol, ridgeCol) {
      const mainC = toRgb(mainCol);
      const stripeL = shadeRgb(mainC, -20);
      const darkC = toRgb(darkCol);
      const stripeR = shadeRgb(darkC, -18);
      const ridgeC = toRgb(ridgeCol);
      const hiC = shadeRgb(mainC, 24);

      for (let i = 0; i < layers; i++) {
        const curL = Math.max(2, wL - i * 3);
        const curR = Math.max(2, wR - i * 3);
        const ly = fy - i * 2;
        const isTop = i === layers - 1;
        this.isoBox(
          fx,
          ly,
          curL,
          curR,
          2,
          isTop ? ridgeC : mainC,
          mainC,
          darkC,
          isTop ? '#fff6bd' : hiC
        );
        if (!isTop) {
          for (let dx = -curL + 2; dx <= curR - 2; dx += 3) {
            const ry = ly - 2 - (Math.abs(dx) >> 1);
            this.set(fx + dx, ry, dx < 0 ? stripeL : stripeR);
          }
        }
      }
      this.set(fx - wL - 1, fy - (wL >> 1) - 2, ridgeC);
      this.set(fx + wR + 1, fy - (wR >> 1) - 2, ridgeC);
    }

    isoClump(cx, cy, rx, ry, darkCol, midCol, lightCol, accentCol) {
      const dC = toRgb(darkCol);
      const mC = toRgb(midCol);
      const lC = toRgb(lightCol);
      const aC = accentCol ? toRgb(accentCol) : null;
      for (let dy = -ry; dy <= ry; dy++) {
        for (let dx = -rx; dx <= rx; dx++) {
          const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
          if (norm <= 1.02) {
            let col = mC;
            if (dx / rx + dy / ry < -0.28) col = lC;
            else if (dx / rx + dy / ry > 0.34) col = dC;
            if (aC && ((dx * 5 - dy * 7) % 13 === 0) && dy < ry * 0.4) {
              col = aC;
            }
            this.set(cx + dx, cy + dy, col);
          }
        }
      }
    }

    selOut(strength = -76) {
      const marks = [];
      for (let y = 1; y < this.h - 1; y++) {
        for (let x = 1; x < this.w - 1; x++) {
          if (!this.isOpaque(x, y)) {
            const nb =
              this.getRgb(x, y + 1) ||
              this.getRgb(x, y - 1) ||
              this.getRgb(x - 1, y) ||
              this.getRgb(x + 1, y);
            if (nb) {
              const tinted = [
                Math.max(28, Math.min(96, (nb[0] + strength) | 0)),
                Math.max(18, Math.min(74, (nb[1] + strength) | 0)),
                Math.max(14, Math.min(66, (nb[2] + strength) | 0))
              ];
              marks.push([x, y, tinted]);
            }
          }
        }
      }
      for (let i = 0; i < marks.length; i++) {
        this.set(marks[i][0], marks[i][1], marks[i][2]);
      }
    }

    commit() {
      this.ctx.putImageData(this.imgData, 0, 0);
      return this.canvas;
    }
  }

  const CACHE = {
    floors: {},
    facilities: {},
    props: {},
    gates: {},
    chibis: {},
    bosses: {},
    bubbles: {}
  };

  function getFloorTile(style, variant = 0) {
    const key = `${style}_${variant}`;
    if (CACHE.floors[key]) return CACHE.floors[key];

    const s = new PixelSurface(66, 36);
    const cx = 33;
    const cy = 17;

    for (let dy = -16; dy <= 16; dy++) {
      for (let dx = -32; dx <= 32; dx++) {
        const dist = Math.abs(dx) + Math.abs(dy) * 2;
        if (dist > 64) continue;
        const isBorder = dist >= 61;
        let col = '#74d44e';

        if (style === 'tatami') {
          if (isBorder) col = '#44692f';
          else if (dist >= 57) col = '#5a8540';
          else col = (dy & 1) === 0 ? '#b2d66b' : '#a5c95f';
        } else if (style === 'pastry') {
          const u = dx + dy * 2 + 64;
          const v = dy * 2 - dx + 64;
          const sub = (((u >> 5) & 1) ^ ((v >> 5) & 1) ^ variant) & 1;
          if (isBorder) col = '#d9bca0';
          else col = sub === 0 ? '#fff9ee' : '#f7dac0';
          if (!isBorder && dx + dy === -10) col = '#ffffff';
        } else if (style === 'manga') {
          const groove = (dx + dy * 2 + 64) % 8 === 0;
          const cross = (dy * 2 - dx + 64) % 24 === 0;
          if (isBorder || groove || cross) col = '#ab733e';
          else col = ((dx + dy * 2) & 8) ? '#e6b173' : '#dba465';
        } else if (style === 'mall') {
          const u = dx + dy * 2 + 64;
          const v = dy * 2 - dx + 64;
          const sub = (((u >> 5) & 1) ^ ((v >> 5) & 1)) & 1;
          if (isBorder) col = '#c7d4e3';
          else if (dx + dy * 2 === -12 || dx + dy * 2 === -10) col = '#ffffff';
          else col = sub === 0 ? '#f5f9fd' : '#e6eef7';
        } else if (style === 'changan') {
          const seam = (dx + dy * 2 + 64) % 16 === 0 || (dy * 2 - dx + 64) % 16 === 0;
          if (isBorder || seam) col = '#7c8691';
          else col = variant === 0 ? '#b8c0ca' : '#abb4be';
        } else if (style === 'pirate') {
          const plank = (dx - dy * 2 + 64) % 8 === 0;
          if (isBorder || plank) col = '#7a4b21';
          else col = ((dx - dy * 2) & 8) ? '#cf924e' : '#c28543';
          if (!isBorder && (dx === -8 || dx === 8) && Math.abs(dy) === 6) col = '#ffe285';
        } else if (style === 'promenade') {
          if (dist > 56) col = variant === 0 ? '#72d44c' : '#68c843';
          else if (dist >= 52) col = '#a89677';
          else {
            const seam = (dx + dy * 2 + 64) % 16 === 0 || (dy * 2 - dx + 64) % 16 === 0;
            col = seam ? '#c2b193' : (variant === 0 ? '#ebe0c9' : '#e2d5bb');
          }
        } else if (style === 'ocean') {
          col = variant === 0 ? '#369ee8' : '#2e91db';
          if ((dy === -4 && Math.abs(dx + 4) < 8) || (dy === 5 && Math.abs(dx - 6) < 7)) {
            col = '#c2f0ff';
          }
        } else {
          col = variant === 0 ? '#74d44e' : '#6ac944';
          if (dx >= -4 && dx <= -1 && dy >= -2 && dy <= -1) col = '#8be665';
          if (variant === 1 && dx === 8 && dy === 3) col = '#fff275';
          if (variant === 1 && dx === 7 && dy === 3) col = '#ffffff';
        }
        s.set(cx + dx, cy + dy, col);
      }
    }

    CACHE.floors[key] = s.commit();
    return CACHE.floors[key];
  }

  function getFacilitySprite(arch, c1, c2, c3, animPhase = 0) {
    const key = `${arch}_${c1}_${c2}_${c3}_${animPhase}`;
    if (CACHE.facilities[key]) return CACHE.facilities[key];

    const s = new PixelSurface(84, 92);
    const fx = 42;
    const fy = 76;

    if (arch === 'rock_onsen') {
      s.isoMat(fx, fy + 1, 28, 28, '#c2bcb0', '#878176', '#aba59a');
      s.isoBox(fx, fy - 1, 23, 23, 6, c2, '#b8844f', '#8c6136', '#f2d7b3');
      s.isoBox(fx, fy - 4, 19, 19, 4, c1, c1, c1, '#e8ffff');
      s.isoClump(fx - 18, fy - 17, 7, 5, '#586069', '#7d8791', '#aeb8c2');
      s.isoClump(fx - 9, fy - 23, 6, 5, '#586069', '#7d8791', '#aeb8c2');
      s.isoClump(fx + 3, fy - 25, 7, 5, '#586069', '#7d8791', '#aeb8c2', c3);
      s.isoClump(fx + 14, fy - 20, 6, 4, '#586069', '#7d8791', '#aeb8c2');
      s.isoBox(fx + 16, fy - 9, 4, 4, 5, '#e6b170', '#cc9554', '#9c6d36', '#ffe6bf');
      s.hline(fx + 13, fy - 11, 6, '#5c3a1e');
      s.rect(fx - 13, fy - 22, 5, 2, '#6bbf59');
      s.rect(fx + 16, fy - 36, 2, 18, '#5c3419');
      s.rect(fx + 8, fy - 35, 9, 8, '#d94436');
      s.rect(fx + 11, fy - 33, 3, 4, '#fff7e8');
      const rip = animPhase === 1 ? 2 : 0;
      s.hline(fx - 9 + rip, fy - 18, 8, '#ffffff');
      s.hline(fx + 2 - rip, fy - 14, 7, '#ffffff');
      s.rect(fx - 6, fy - 29 - rip, 2, 4, '#ffffff');
      s.rect(fx + 3, fy - 32 + rip, 2, 4, '#ffffff');

    } else if (arch === 'tatami_room') {
      s.isoMat(fx, fy, 26, 26, '#b0d46a', '#43692e', '#5a8540');
      s.isoBox(fx - 1, fy - 25, 23, 2, 16, '#6e401f', '#fff8e8', '#e3d5ba', '#965c33');
      s.isoBox(fx + 1, fy - 25, 2, 23, 16, '#6e401f', '#fff8e8', '#ede0c7', '#965c33');
      s.vline(fx - 15, fy - 33, 11, '#c4ad89');
      s.vline(fx - 9, fy - 36, 11, '#c4ad89');
      for (let d = 3; d <= 20; d++) {
        s.set(fx - d, fy - 25 - (d >> 1) - 5, '#c4ad89');
        s.set(fx - d, fy - 25 - (d >> 1) - 10, '#c4ad89');
      }
      for (let d = 7; d <= 14; d++) {
        const sy = fy - 26 - (d >> 1);
        for (let h = 3; h <= 11; h++) {
          const isFrame = d === 7 || d === 14 || h === 3 || h === 11;
          s.set(fx + d, sy - h, isFrame ? c3 : '#fffdf7');
        }
      }
      s.isoBox(fx - 11, fy - 10, 5, 5, 2, c1, c1, c2, '#ffe6de');
      s.isoBox(fx + 11, fy - 10, 5, 5, 2, c1, c1, c2, '#ffe6de');
      s.isoBox(fx, fy - 19, 5, 5, 2, c1, c1, c2, '#ffe6de');
      s.isoBox(fx, fy - 7, 10, 10, 5, '#8f5128', '#753f1c', '#572d12', '#ba7241');
      s.isoBox(fx - 2, fy - 15, 3, 3, 3, '#fffdf7', '#e2e8f0', '#cbd5e0', '#ffffff');
      s.rect(fx + 3, fy - 16, 2, 2, '#68c763');
      s.rect(fx - 5, fy - 14, 2, 2, '#68c763');

    } else if (arch === 'sakura_zen') {
      s.isoBox(fx, fy, 26, 26, 3, '#f0ece1', '#ccc5b4', '#a39c8c', '#ffffff');
      for (let r = -16; r <= 14; r += 4) {
        s.hline(fx - 14 + Math.abs(r >> 1), fy - 16 + (r >> 1), 26 - Math.abs(r), '#d4cdbc');
      }
      s.isoBox(fx + 12, fy - 9, 4, 4, 9, '#a0a7b0', '#8b9299', '#6b7178', '#d2d9e0');
      s.isoBox(fx + 12, fy - 18, 6, 6, 3, '#8b9299', '#767c82', '#595e63', '#c0c8d1');
      s.rect(fx + 11, fy - 16, 3, 3, '#ffd44c');
      s.isoBox(fx - 6, fy - 15, 3, 3, 14, '#734224', '#734224', '#522d17', '#995c36');
      s.rect(fx - 4, fy - 30, 6, 3, '#6e3f22');
      s.isoClump(fx - 13, fy - 32, 10, 7, c2, c1, c3, '#ffffff');
      s.isoClump(fx + 4, fy - 31, 9, 7, c2, c1, c3, '#ffffff');
      s.isoClump(fx - 3, fy - 38, 12, 8, c2, c1, c3, '#ffffff');
      s.set(fx - 4, fy - 10, c1);
      s.set(fx + 3, fy - 8, c3);

    } else if (arch === 'manga_desk') {
      s.isoMat(fx, fy, 26, 26, '#a3dcf7', '#4f9ac7', '#89ccf0');
      s.isoBox(fx - 3, fy - 6, 20, 12, 10, '#ebb878', '#cf9b5b', '#a1723b', '#fce4be');
      s.isoMat(fx - 4, fy - 17, 10, 7, '#4ec26b', '#2e8746');
      s.isoMat(fx - 4, fy - 18, 6, 4, '#ffffff', '#d0d9e3');
      s.vline(fx - 16, fy - 29, 9, '#f0f4f8');
      s.hline(fx - 16, fy - 29, 7, '#f0f4f8');
      s.rect(fx - 10, fy - 28, 4, 2, '#fff099');
      s.isoBox(fx + 6, fy - 18, 4, 4, 5, c1, c1, c2, '#ffffff');
      s.set(fx + 5, fy - 24, '#ff5964');
      s.set(fx + 7, fy - 24, '#38a1eb');
      s.isoBox(fx - 12, fy - 20, 4, 4, 4, c3, '#ef5b46', '#b83928', '#ffffff');
      s.isoBox(fx + 7, fy + 1, 7, 7, 6, '#808b96', '#68727d', '#4b535c', '#aeb9c4');
      s.isoBox(fx + 10, fy - 5, 3, 7, 8, '#68727d', '#808b96', '#4b535c', '#aeb9c4');

    } else if (arch === 'vending_nook') {
      s.isoMat(fx, fy, 24, 22, '#ebe3cf', '#b8ab8f');
      s.isoBox(fx - 3, fy - 3, 15, 10, 27, c1, c1, c2, '#ffffff');
      const cols = ['#38a1eb', '#4ec244', '#ff9f1c', '#f05d7b', '#9b6be0'];
      for (let d = 2; d <= 13; d++) {
        const by = fy - 3 - (d >> 1);
        for (let h = 11; h <= 23; h++) {
          s.set(fx - 3 - d, by - h, '#f2fbff');
        }
        for (let h = 3; h <= 7; h++) {
          s.set(fx - 3 - d, by - h, '#272c33');
        }
      }
      for (let b = 0; b < 5; b++) {
        const d = 3 + b * 2;
        const by = fy - 3 - (d >> 1);
        s.vline(fx - 3 - d, by - 22, 4, cols[b]);
        s.vline(fx - 3 - d, by - 16, 4, cols[(b + 2) % 5]);
      }
      s.isoBox(fx + 13, fy - 4, 5, 5, 6, '#d68854', '#b86e3d', '#8c5028', '#f2b082');
      s.isoClump(fx + 13, fy - 15, 7, 6, '#2b7830', '#4ec244', '#8ce87a');

    } else if (arch === 'cake_showcase') {
      s.isoMat(fx, fy + 1, 26, 22, '#fff2f6', '#e3a6b9', '#fadce6');
      s.isoBox(fx, fy - 1, 22, 13, 10, '#fff8eb', '#d99659', '#ab703a', '#ffe6c4');
      s.isoBox(fx, fy - 11, 21, 12, 10, '#e3f9ff', '#b5eeff', '#87dcf5', '#ffffff');
      s.hline(fx - 14, fy - 16, 18, '#ffffff');
      s.isoBox(fx - 10, fy - 17, 4, 3, 3, '#ffffff', '#fff0f3', '#f2d0d9', '#ffffff');
      s.set(fx - 10, fy - 21, c1);
      s.isoBox(fx - 3, fy - 15, 4, 3, 3, c2, c2, '#5e351e', '#fff5cc');
      s.isoBox(fx + 4, fy - 17, 4, 3, 3, c3, c3, '#cc9214', '#ffffff');
      s.set(fx + 4, fy - 21, '#ff4d6d');
      s.isoBox(fx + 13, fy - 21, 5, 5, 5, '#ffca38', '#e0a419', '#b5800b', '#fff2a6');

    } else if (arch === 'brick_oven') {
      s.isoMat(fx, fy, 25, 24, '#e3dac8', '#a39782', '#cfc5b2');
      s.isoBox(fx - 3, fy - 3, 17, 15, 18, '#c75f40', '#d96e4e', '#a1462c', '#ed9174');
      for (let by = fy - 17; by <= fy - 6; by += 4) {
        s.hline(fx - 17, by, 14, '#8f3c24');
      }
      s.rect(fx + 2, fy - 14, 8, 7, '#2b150c');
      s.rect(fx + 3, fy - 13, 6, 5, animPhase === 1 ? '#ffe375' : '#ff9924');
      s.isoBox(fx - 7, fy - 21, 5, 5, 11, '#6b6461', '#807773', '#524c49', '#a69c98');
      s.isoClump(fx - 7, fy - 35 - animPhase, 5, 4, '#d0d7de', '#eef3f7', '#ffffff');
      s.isoBox(fx + 13, fy - 3, 6, 6, 7, '#deb071', '#c29253', '#966b36', '#fae0b8');
      s.isoClump(fx + 13, fy - 12, 4, 2, '#c97e28', '#f5ad42', '#ffe082');

    } else if (arch === 'parasol_cafe') {
      s.isoMat(fx, fy + 1, 25, 25, '#eaf5e4', '#97c484');
      s.isoBox(fx - 13, fy - 6, 5, 5, 6, c2, c2, '#784a2a', '#ffffff');
      s.isoBox(fx + 13, fy - 6, 5, 5, 6, c2, c2, '#784a2a', '#ffffff');
      s.isoBox(fx, fy - 3, 11, 11, 8, '#ffffff', '#edf2f7', '#cbd5e0', '#ffffff');
      s.isoBox(fx - 3, fy - 12, 3, 3, 2, '#ffffff', c1, c1, '#ffffff');
      s.isoBox(fx + 3, fy - 12, 2, 2, 2, '#6e4226', '#ffffff', '#cbd5e0', '#ffffff');
      s.rect(fx - 1, fy - 33, 2, 19, '#5c381e');
      s.isoTiledRoof(fx, fy - 30, 18, 18, 4, c1, c3, '#ffffff');

    } else if (arch === 'bookshelf_wall') {
      s.isoMat(fx, fy, 25, 22, '#f5e6c8', '#b89b6c');
      s.isoBox(fx - 2, fy - 4, 22, 8, 25, '#9e6234', '#b87642', '#7a4823', '#d9965f');
      const spines = [c1, c2, c3, '#38a1eb', '#4ec244', '#ffca38', '#ef5b46'];
      for (let row = 0; row < 4; row++) {
        s.hline(fx - 20, fy - 23 + row * 5, 18, '#5c3518');
        for (let b = 0; b < 8; b++) {
          s.rect(fx - 20 + b * 2, fy - 27 + row * 5, 2, 4, spines[(row * 3 + b) % spines.length]);
        }
      }
      s.isoBox(fx + 9, fy - 2, 6, 6, 8, '#deb071', '#bf8e4e', '#8f6432', '#fae0b8');
      s.isoMat(fx + 9, fy - 11, 5, 4, '#ffffff', '#cbd5e0');

    } else if (arch === 'pingpong_court') {
      s.isoMat(fx, fy, 26, 26, '#f5e8cc', '#b89f72', '#e8d7b5');
      s.rect(fx - 13, fy - 8, 2, 5, '#363f47');
      s.rect(fx + 11, fy - 8, 2, 5, '#363f47');
      s.isoBox(fx, fy - 6, 20, 16, 4, '#2476c9', '#1b5b9e', '#134375', '#ffffff');
      for (let i = -11; i <= 11; i++) {
        s.set(fx + i, fy - 15 - (i >> 1), '#ffffff');
        s.set(fx + i, fy - 16 - (i >> 1), '#dce8f5');
      }
      s.rect(fx - 11, fy - 13, 4, 2, '#ef5b46');
      s.rect(fx + 7, fy - 18, 4, 2, '#ffca38');
      s.rect(fx + (animPhase === 1 ? -3 : 3), fy - 20, 2, 2, '#ffffff');

    } else if (arch === 'arcade_gacha') {
      s.isoMat(fx, fy, 25, 23, '#433a59', '#7c6ca3', '#53486e');
      s.isoBox(fx - 8, fy - 3, 9, 9, 22, c1, c1, '#8c2b20', '#ffe066');
      s.isoBox(fx + 5, fy - 6, 9, 9, 22, c2, c2, '#283d70', '#ffe066');
      s.rect(fx - 13, fy - 21, 7, 6, '#63f5c8');
      s.rect(fx, fy - 24, 7, 6, '#78d8ff');
      s.isoBox(fx + 15, fy - 2, 5, 5, 9, '#ef5b46', '#ef5b46', '#b83928', '#ffffff');
      s.isoBox(fx + 15, fy - 11, 5, 5, 6, '#d9f5ff', '#a8e6ff', '#7ac7e6', '#ffffff');

    } else if (arch === 'tang_pavilion') {
      s.isoMat(fx, fy + 1, 26, 26, '#d6cfc2', '#999184');
      s.isoBox(fx, fy - 1, 22, 22, 16, '#f7ebd4', '#fff6e3', '#dfd0b4', '#ffffff');
      s.vline(fx - 21, fy - 26, 16, '#9e2c20');
      s.vline(fx, fy - 17, 16, '#9e2c20');
      s.vline(fx + 21, fy - 26, 16, '#781f16');
      s.rect(fx - 15, fy - 20, 8, 7, '#ffe599');
      s.rect(fx + 5, fy - 19, 10, 6, c3);
      s.rect(fx + 7, fy - 13, 7, 8, '#382012');
      s.rect(fx - 20, fy - 20, 3, 4, '#ff4938');
      s.rect(fx + 18, fy - 20, 3, 4, '#ff4938');
      s.isoTiledRoof(fx, fy - 17, 26, 26, 5, c1, c2, '#ffd454');

    } else if (arch === 'fashion_boutique') {
      s.isoMat(fx, fy, 26, 24, '#fcf0f5', '#d9a3b8', '#f5dce6');
      s.isoBox(fx - 3, fy - 22, 20, 4, 18, '#ffffff', '#fff7fa', '#e6d5dc', '#ffca38');
      s.isoBox(fx - 13, fy - 14, 4, 4, 9, c1, c1, shadeRgb(c1, -30), '#ffffff');
      s.rect(fx - 14, fy - 25, 3, 3, '#ffe0bd');
      s.isoBox(fx - 4, fy - 18, 4, 4, 9, c2, c2, shadeRgb(c2, -30), '#ffffff');
      s.rect(fx - 5, fy - 29, 3, 3, '#ffe0bd');
      s.isoBox(fx + 7, fy - 3, 12, 9, 8, '#ffffff', '#ead7c5', '#c2ab95', '#ffffff');
      s.isoBox(fx + 5, fy - 11, 4, 3, 4, c3, c3, '#b8840b', '#ffffff');
      s.isoBox(fx + 10, fy - 13, 4, 3, 4, c1, c1, '#9e2b20', '#ffffff');

    } else if (arch === 'deck_cannon') {
      s.isoMat(fx, fy, 25, 23, '#bd8144', '#73471c', '#9e6730');
      s.isoBox(fx, fy - 3, 16, 12, 7, '#cc7c37', '#b36727', '#854918', '#ed9f5a');
      s.rect(fx - 11, fy - 4, 4, 4, '#3b2410');
      s.rect(fx + 7, fy - 4, 4, 4, '#3b2410');
      s.isoBox(fx + 3, fy - 10, 18, 6, 6, '#4f5861', '#636e78', '#343a40', '#94a2b0');
      s.isoBox(fx + 9, fy - 12, 4, 6, 6, '#ffca38', '#e0a419', '#a87708', '#fff2a6');
      s.isoClump(fx - 15, fy - 8, 5, 4, '#222629', '#41484f', '#737d87');
      s.isoBox(fx - 7, fy - 19, 5, 5, 8, '#9e5e2e', '#874d22', '#613515', '#c9834d');

    } else if (arch === 'pirate_helm') {
      s.isoBox(fx, fy, 24, 24, 5, '#cc8c49', '#ad7134', '#805121', '#ebb070');
      s.isoBox(fx - 6, fy - 10, 5, 5, 12, '#75431c', '#8f5527', '#542e11', '#b8743d');
      s.isoClump(fx - 6, fy - 23, 6, 7, '#542e11', '#8f5527', '#cc8449', '#ffca38');
      s.isoBox(fx + 9, fy - 7, 8, 7, 8, '#ffca38', '#a15924', '#733d15', '#ffe97d');
      s.isoClump(fx + 9, fy - 15, 5, 3, '#d49415', '#ffca38', '#fff7ad', '#ff4d6d');

    } else {
      s.isoBox(fx, fy, 23, 23, 5, '#f0ebe1', '#d6d0c2', '#aba596', '#ffffff');
      s.isoBox(fx, fy - 5, 16, 16, 5, '#fff7d9', '#e8ca76', '#c2a34c', '#ffffff');
      s.isoBox(fx, fy - 10, 9, 9, 12, c1, c1, c2, '#fff5ad');
      s.isoBox(fx, fy - 22, 11, 11, 10, '#ffd442', '#ffca38', '#d99e14', '#fff6b3');
      s.rect(fx - 7, fy - 28, 8, 3, '#3b2410');
      s.isoBox(fx, fy - 32, 4, 4, 4, c3, c3, c2, '#ffffff');
    }

    s.selOut(-76);
    CACHE.facilities[key] = s.commit();
    return CACHE.facilities[key];
  }

  function getPropSprite(kind) {
    if (CACHE.props[kind]) return CACHE.props[kind];
    const s = new PixelSurface(48, 58);

    if (kind === 'sakura') {
      s.isoBox(24, 52, 4, 4, 16, '#7d4928', '#7d4928', '#59321a', '#a3653d');
      s.isoClump(15, 29, 11, 8, '#d9688e', '#ff9ebb', '#ffd4e3', '#ffffff');
      s.isoClump(32, 30, 10, 7, '#d9688e', '#ff9ebb', '#ffd4e3', '#ffffff');
      s.isoClump(24, 20, 13, 9, '#d9688e', '#ff9ebb', '#ffd4e3', '#ffffff');
    } else if (kind === 'lantern') {
      s.isoBox(24, 52, 6, 6, 3, '#b0b7c0', '#969da6', '#737980', '#dce3eb');
      s.isoBox(24, 49, 3, 3, 22, '#8c281e', '#a63226', '#661a13', '#cc493b');
      s.isoBox(24, 27, 7, 7, 10, '#ff4f3d', '#ff4f3d', '#cf3223', '#ffe375');
      s.isoTiledRoof(24, 17, 10, 10, 3, '#4a2e1b', '#331e11', '#ffca38');
    } else if (kind === 'mast') {
      s.isoBox(24, 54, 4, 4, 44, '#78471e', '#945b2b', '#573214', '#bd7c46');
      s.isoBox(24, 38, 17, 4, 20, '#ffffff', '#fffaf0', '#dfd4be', '#ffffff');
      for (let d = -15; d <= 1; d++) {
        const ry = 28 - (Math.abs(d) >> 1);
        s.set(24 + d, ry, '#d94436');
        s.set(24 + d, ry + 1, '#d94436');
      }
      s.isoBox(24, 15, 7, 7, 3, '#8c5326', '#75431c', '#542e11', '#c27d44');
      s.rect(24, 4, 10, 5, '#e04838');
      s.rect(26, 5, 3, 3, '#ffca38');
    } else {
      s.isoBox(24, 52, 4, 4, 16, '#7d4928', '#7d4928', '#59321a', '#a3653d');
      s.isoClump(16, 29, 11, 8, '#2e7d32', '#52c447', '#8ce87d', '#ffe066');
      s.isoClump(32, 30, 10, 7, '#2e7d32', '#52c447', '#8ce87d');
      s.isoClump(24, 20, 13, 9, '#2e7d32', '#52c447', '#8ce87d', '#ffffff');
    }

    s.selOut(-76);
    CACHE.props[kind] = s.commit();
    return CACHE.props[kind];
  }

  function getIsoGateSprite(gateColor) {
    if (CACHE.gates[gateColor]) return CACHE.gates[gateColor];
    const s = new PixelSurface(68, 64);
    const fx = 36;
    const fy = 54;
    const darkC = shadeRgb(gateColor, -34);

    s.isoBox(fx - 18, fy - 9, 3, 3, 21, '#75431e', '#8c5327', '#542e12', '#b5723f');
    s.isoBox(fx + 2, fy + 1, 3, 3, 21, '#75431e', '#8c5327', '#542e12', '#b5723f');
    for (let dx = -15; dx <= -1; dx++) {
      const yTop = fy - 18 + (dx >> 1);
      if ((dx + 16) % 5 !== 0) {
        for (let h = 0; h < 9; h++) {
          s.set(fx + dx, yTop + h, h === 8 ? '#fff7e6' : (dx < -8 ? gateColor : darkC));
        }
      }
      if (dx >= -9 && dx <= -7) {
        s.set(fx + dx, yTop + 3, '#fff9eb');
        s.set(fx + dx, yTop + 5, '#fff9eb');
      }
    }
    s.isoBox(fx + 4, fy - 17, 24, 5, 3, '#5c3417', '#75431e', '#42230d', '#9e6033');
    s.isoTiledRoof(fx + 4, fy - 20, 26, 7, 3, '#4f3524', '#362216', '#ffd257');

    s.selOut(-76);
    CACHE.gates[gateColor] = s.commit();
    return CACHE.gates[gateColor];
  }

  function getChibiSprite(shirtHex, style = 'hair', frame = 0) {
    const key = `${shirtHex}_${style}_${frame}`;
    if (CACHE.chibis[key]) return CACHE.chibis[key];

    const s = new PixelSurface(24, 30);
    const cx = 12;
    const step = frame === 1 ? -1 : (frame === 2 ? 1 : 0);

    s.rect(cx - 4, 25 + (step > 0 ? -1 : 0), 3, 2, '#4a2c18');
    s.rect(cx + 1, 25 + (step < 0 ? -1 : 0), 3, 2, '#4a2c18');

    if (style === 'kairobot') {
      s.rect(cx - 4, 16, 9, 9, '#e34936');
      s.rect(cx + 2, 16, 3, 9, '#b53324');
      s.rect(cx - 6, 17, 2, 5, '#ffd038');
      s.rect(cx + 5, 17, 2, 5, '#d9a416');
      s.rect(cx - 1, 18, 3, 3, '#fff099');
      s.rect(cx - 5, 7, 11, 9, '#ffd038');
      s.rect(cx + 3, 7, 3, 9, '#e0aa19');
      s.rect(cx - 2, 5, 5, 2, '#ffd038');
      s.rect(cx - 4, 10, 8, 2, '#281e19');
      s.selOut(-78);
      CACHE.chibis[key] = s.commit();
      return CACHE.chibis[key];
    }

    const rgbS = toRgb(shirtHex);
    const rgbDark = shadeRgb(rgbS, -34);
    s.rect(cx - 4, 16, 5, 9, rgbS);
    s.rect(cx + 1, 16, 3, 9, rgbDark);
    s.rect(cx - 6, 17 + (step < 0 ? -1 : 0), 2, 5, rgbS);
    s.rect(cx + 4, 17 + (step > 0 ? -1 : 0), 2, 5, rgbDark);
    s.rect(cx - 1, 16, 2, 3, '#fffdf5');

    s.rect(cx - 4, 8, 8, 8, '#ffe1bf');
    s.rect(cx + 2, 8, 2, 8, '#f0c79c');
    s.rect(cx - 3, 11, 1, 2, '#29170e');
    s.rect(cx + 1, 11, 1, 2, '#29170e');
    s.set(cx - 4, 13, '#ff8ca5');
    s.set(cx + 2, 13, '#ff8ca5');

    if (style === 'chef') {
      s.rect(cx - 4, 6, 8, 3, '#593620');
      s.rect(cx - 4, 1, 8, 6, '#ffffff');
      s.rect(cx + 1, 1, 3, 6, '#dfe6ed');
    } else if (style === 'beret') {
      s.rect(cx - 4, 6, 8, 3, '#4a2e1b');
      s.rect(cx - 5, 4, 10, 3, '#4ec244');
      s.rect(cx + 1, 4, 4, 3, '#36992e');
    } else if (style === 'towel') {
      s.rect(cx - 5, 6, 10, 3, '#4a2e1b');
      s.rect(cx - 3, 4, 6, 3, '#ffffff');
      s.rect(cx - 1, 2, 2, 2, '#ff9914');
    } else if (style === 'tang') {
      s.rect(cx - 5, 6, 10, 3, '#2b201d');
      s.rect(cx - 2, 3, 4, 3, '#2b201d');
      s.rect(cx - 7, 7, 2, 1, '#2b201d');
      s.rect(cx + 5, 7, 2, 1, '#2b201d');
      s.rect(cx - 1, 5, 2, 1, '#ffca38');
    } else if (style === 'pirate') {
      s.rect(cx - 6, 5, 12, 3, '#2d232e');
      s.rect(cx - 4, 3, 8, 3, '#2d232e');
      s.rect(cx - 1, 4, 2, 2, '#ffca38');
    } else {
      s.rect(cx - 5, 5, 10, 4, '#59351f');
      s.rect(cx - 5, 8, 2, 4, '#59351f');
      s.rect(cx + 3, 8, 2, 4, '#3d2213');
    }

    s.selOut(-78);
    CACHE.chibis[key] = s.commit();
    return CACHE.chibis[key];
  }

  function getBossSprite(frame = 0) {
    const key = `boss_${frame}`;
    if (CACHE.bosses[key]) return CACHE.bosses[key];

    const s = new PixelSurface(40, 42);
    const hop = frame === 1 ? -2 : 0;
    s.isoBox(20, 38 + hop, 10, 10, 13, '#8c62ff', '#7c4dff', '#5c33cc', '#b394ff');
    s.rect(5, 22 + hop, 4, 9, '#7c4dff');
    s.rect(31, 22 + hop, 4, 9, '#5c33cc');
    s.isoBox(20, 24 + hop, 11, 11, 12, '#f0bf78', '#d9a15b', '#b58041', '#ffe0ad');
    s.rect(12, 16 + hop, 4, 2, '#24140a');
    s.rect(22, 16 + hop, 4, 2, '#24140a');
    s.set(13, 17 + hop, '#ff4538');
    s.set(23, 17 + hop, '#ff4538');
    s.rect(15, 20 + hop, 8, 2, '#24140a');

    s.selOut(-76);
    CACHE.bosses[key] = s.commit();
    return CACHE.bosses[key];
  }

  function getEmoteBubble(kind) {
    if (CACHE.bubbles[kind]) return CACHE.bubbles[kind];
    const s = new PixelSurface(17, 17);
    s.rect(3, 1, 11, 11, '#ffffff');
    s.rect(2, 2, 13, 9, '#ffffff');
    s.rect(7, 12, 3, 2, '#ffffff');
    s.set(8, 14, '#ffffff');

    if (kind === 'heart') {
      s.rect(5, 4, 3, 3, '#f04e5e');
      s.rect(9, 4, 3, 3, '#f04e5e');
      s.rect(6, 6, 5, 3, '#f04e5e');
      s.set(8, 9, '#f04e5e');
    } else if (kind === 'bulb') {
      s.rect(6, 3, 5, 5, '#38a1eb');
      s.rect(7, 8, 3, 2, '#ffca38');
      s.set(7, 4, '#ffffff');
    } else if (kind === 'fire') {
      s.rect(6, 5, 5, 5, '#ef5b46');
      s.rect(7, 3, 3, 6, '#ffca38');
    } else {
      s.rect(6, 3, 5, 7, '#ffca38');
      s.rect(7, 4, 3, 5, '#e09512');
    }

    s.selOut(-85);
    CACHE.bubbles[kind] = s.commit();
    return CACHE.bubbles[kind];
  }

  function renderSynthesisIcon(ctx, gameId, i1, i2, i3) {
    const p = new PixelSurface(32, 32);
    const cBase = ['#e8b574', '#d99652', '#f0cf95', '#c77e42'][i1 % 4];
    const cCore = ['#fff8eb', '#6fcf63', '#855538', '#ffe070'][i2 % 4];
    const cTop = ['#ff4d6d', '#ff9f24', '#ffd700', '#38a1eb'][i3 % 4];

    if (gameId === 'manga') {
      p.isoBox(16, 27, 10, 8, 4, '#ffffff', '#e2e8f0', '#cbd5e0', '#ffffff');
      p.isoBox(16, 23, 9, 7, 3, cCore, cBase, '#8c3b2b', '#fff5b8');
      p.rect(13, 10, 6, 7, cTop);
      p.vline(22, 8, 12, '#4a2b13');
    } else if (gameId === 'pirate') {
      p.isoBox(16, 27, 10, 8, 7, '#a8642a', '#8c4f1d', '#633611', '#ffca38');
      p.isoBox(16, 20, 10, 8, 3, cTop, '#ffca38', '#cf9315', '#fff8b8');
      p.isoClump(16, 13, 3, 3, '#b82838', cTop, '#ffffff');
    } else {
      p.isoBox(16, 28, 11, 11, 2, '#f0f5fa', '#d0dbe6', '#aebbc9', '#ffffff');
      p.isoBox(16, 25, 8, 8, 4, cBase, cBase, '#99622e', '#ffe5ba');
      p.isoBox(16, 21, 7, 7, 4, cCore, cCore, '#bfa88a', '#ffffff');
      p.isoClump(16, 12, 3, 3, cTop, cTop, '#ffffff');
    }

    p.selOut(-78);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 32, 32);
    ctx.drawImage(p.commit(), 0, 0);
  }

  window.KairoSprites = {
    getFloorTile,
    getFacilitySprite,
    getPropSprite,
    getIsoGateSprite,
    getChibiSprite,
    getBossSprite,
    getEmoteBubble,
    renderSynthesisIcon
  };
})();
