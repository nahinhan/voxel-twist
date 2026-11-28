// Crumbs, dust and sparks: short-lived specks that make a dig, a pour and a shard feel like they
// happened. Each one is a position in blocks, a velocity, a colour and a life in seconds.

export function createParticles(random) {
  const list = [];

  function add(x, y, vx, vy, life, size, color, gravity) {
    if (list.length > 900) list.shift();
    list.push({ x, y, vx, vy, life, max: life, size, color, gravity });
  }

  /** Rubble thrown out of a block that was broken. */
  function burst(cx, cy, color, count) {
    for (let i = 0; i < count; i += 1) {
      add(cx + 0.5 + (random() - 0.5) * 0.6, cy + 0.5 + (random() - 0.5) * 0.6, (random() - 0.5) * 5, -random() * 4.2, 0.35 + random() * 0.45, 1.5 + random() * 3, color, 22);
    }
  }

  /** A puff of dust where the ground gives way. */
  function dust(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      add(x + random(), y + random(), (random() - 0.5) * 1.6, -random() * 1.2, 0.5 + random() * 0.7, 1 + random() * 2.5, '#c9b79a', 2);
    }
  }

  /** Bright sparks pulled out of emberglass. */
  function sparks(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 1.5 + random() * 4;
      add(x + 0.5, y + 0.5, Math.cos(angle) * speed, Math.sin(angle) * speed - 1, 0.6 + random() * 0.8, 1.5 + random() * 2.5, random() < 0.5 ? '#ffd694' : '#ff9f43', 4);
    }
  }

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function clear() {
    list.length = 0;
  }

  return { list, burst, dust, sparks, update, clear };
}
