/**
 * Lightweight client-side undertone detector.
 * Samples pixels from the upper-center region of the uploaded photo
 * and classifies skin undertone as 'warm', 'cool', or 'neutral'.
 * Runs entirely in the browser; no image data is uploaded or stored by this helper.
 */
export const detectUndertoneFromFile = (file) =>
  new Promise((resolve) => {
    if (!file || typeof document === 'undefined') {
      resolve('neutral');
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 64;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);

        // Sample upper-center 25%–55% vertically, 35%–65% horizontally
        const startX = Math.floor(size * 0.35);
        const endX = Math.floor(size * 0.65);
        const startY = Math.floor(size * 0.15);
        const endY = Math.floor(size * 0.45);

        const data = ctx.getImageData(startX, startY, endX - startX, endY - startY).data;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Filter out very dark or blown-out pixels
          if (r + g + b > 120 && r + g + b < 700) {
            rSum += r;
            gSum += g;
            bSum += b;
            count += 1;
          }
        }

        if (count === 0) {
          resolve('neutral');
          return;
        }

        const rAvg = rSum / count;
        const bAvg = bSum / count;
        const warmthDiff = rAvg - bAvg;

        if (warmthDiff > 28) resolve('warm');
        else if (warmthDiff < 12) resolve('cool');
        else resolve('neutral');
      } catch {
        resolve('neutral');
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('neutral');
    };

    img.src = url;
  });
