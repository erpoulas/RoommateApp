// celebrate() throws confetti over the page. It returns a promise that's done when the confetti has landed.

const CONFETTI_COLORS = ['#BAC366', '#3FC5E4', '#F6FF00', '#9826D1', '#FF3300', '#FF7BD5'];
const CONFETTI_MS = 1600;

function celebrate() {
  // Some people get unwell from motion and turn it off on their device
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  document.body.append(canvas);
  const context = canvas.getContext('2d');

  // Every piece shoots up from the middle in a random direction
  const pieces = Array.from({ length: 120 }, (_, i) => ({
    x: innerWidth / 2,
    y: innerHeight * 0.6,
    speedX: (Math.random() - 0.5) * innerWidth * 1.6,
    speedY: -innerHeight * (0.5 + Math.random() * 0.9),
    size: 6 + Math.random() * 6,
    spin: Math.random() * 12,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]
  }));

  return new Promise(resolve => {
    const start = performance.now();
    function draw(now) {
      const seconds = (now - start) / 1000;
      if (now - start > CONFETTI_MS) {
        canvas.remove();
        return resolve();
      }
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.globalAlpha = Math.min(1, (CONFETTI_MS - (now - start)) / 400); // fades out at the end
      for (const { x, y, speedX, speedY, size, spin, color } of pieces) {
        context.save();
        // Gravity pulls each piece back down
        context.translate(x + speedX * seconds, y + speedY * seconds + innerHeight * seconds * seconds);
        context.rotate(spin * seconds);
        context.fillStyle = color;
        context.fillRect(-size / 2, -size / 4, size, size / 2);
        context.restore();
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  });
}
