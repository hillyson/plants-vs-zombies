const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Game, PLANTS, FUSIONS, fusionFor } = require('../engine.js');
const advance = (g, seconds) => { for (let n = 0; n < Math.round(seconds * 20); n++) g.step(0.05); };
const battle = () => { const g = new Game(1, () => 0.5); g.start(); g.schedule = [{ at: 9999, type: 'Zombie', row: 0, wave: 1 }]; return g; };
test('planting validates funds, cooldown, occupied cells and coordinates without charging', () => {
  const g = battle(); assert.equal(g.plant('Peashooter', 0, 0).ok, true); assert.equal(g.sun, 50);
  assert.equal(g.plant('Peashooter', 0, 1).ok, false); assert.equal(g.plant('SunFlower', 0, 0).ok, false); assert.equal(g.plant('SunFlower', -1, 0).ok, false); assert.equal(g.plant('SunFlower', 0.2, 0).ok, false); assert.equal(g.sun, 50);
  assert.equal(g.plant('SunFlower', 1, 0).ok, true); assert.equal(g.plants.length, 2); assert.equal(g.sun, 0);
});
test('sunflowers produce collectible sun; collection is idempotent', () => {
  const g = battle(); g.nextSky = 9999; g.plant('SunFlower', 0, 0); advance(g, 5.1); assert.equal(g.suns.length, 1); const id = g.suns[0].id;
  assert.equal(g.collect(id), true); assert.equal(g.sun, 125); assert.equal(g.collect(id), false); assert.equal(g.sun, 125);
});
test('cooldowns expire and shoveling removes a plant without refund', () => {
  const g = battle(); g.nextSky = 9999; g.plant('SunFlower', 0, 0); assert.equal(g.plant('SunFlower', 0, 1).ok, false); advance(g, 5.1);
  assert.equal(g.plant('SunFlower', 0, 1).ok, true); assert.equal(g.shovel(0, 0), true); assert.equal(g.sun, 50); assert.equal(g.shovel(0, 0), false);
});
test('pause freezes clock, zombies, suns and cooldowns and rejects actions', () => {
  const g = battle(); g.plant('Peashooter', 0, 0); const z = g.spawn('Zombie', 1, 600); g.addSun(300, 200); g.pause(); const before = JSON.stringify(g); advance(g, 20); assert.equal(JSON.stringify(g), before); assert.equal(g.collect(g.suns[0].id), false); assert.equal(g.shovel(0, 0), false); assert.equal(g.plant('WallNut', 2, 2).ok, false); g.resume(); advance(g, 1); assert.ok(z.x < 600);
});
test('peas hit only their own lane and kill zombies', () => {
  const g = battle(); g.plant('Peashooter', 0, 0); const same = g.spawn('Zombie', 0, 530); const other = g.spawn('Zombie', 1, 530); advance(g, 15); assert.ok(!g.zombies.includes(same)); assert.equal(other.hp, 180); assert.equal(g.kills, 1);
});
test('ice peas deal damage and halve walking speed', () => {
  const g = battle(); g.sun = 1000; g.plant('SnowPea', 0, 0); const z = g.spawn('Zombie', 0, 430); advance(g, 1.5); assert.ok(z.slow > 0); assert.ok(z.hp < 180); const x = z.x; advance(g, 1); assert.ok(Math.abs((x - z.x) - 5.5) < 0.01);
});
test('repeater fires two separately colliding peas', () => {
  const g = battle(); g.sun = 200; g.plant('Repeater', 0, 0); const z = g.spawn('BucketheadZombie', 0, 400); advance(g, 1.3); assert.equal(z.hp, 960);
});
test('zombies stop to eat, destroy blockers and then move again', () => {
  const g = battle(); g.plant('SunFlower', 0, 0); const z = g.spawn('Zombie', 0, 220); advance(g, 1); assert.equal(z.x, 220); assert.ok(g.plants[0].hp < 300); advance(g, 5); assert.equal(g.plants.length, 0); assert.ok(z.x < 220);
});
test('cherry bomb damages only its 3 by 3 neighborhood and is consumed', () => {
  const g = battle(); g.plant('CherryBomb', 2, 4); const x = g.center(2, 4).x;
  g.spawn('BucketheadZombie', 2, x + 60); g.spawn('ConeheadZombie', 1, x + 60); const farRow = g.spawn('Zombie', 0, x); const farCol = g.spawn('Zombie', 2, x + 250);
  advance(g, 1.2); assert.equal(g.kills, 2); assert.equal(g.plants.length, 0); assert.equal(farRow.hp, 180); assert.equal(farCol.hp, 180);
});
test('lawnmower sweeps its lane once, and a subsequent breach loses', () => {
  const g = battle(); g.spawn('BucketheadZombie', 0, 120); g.spawn('BucketheadZombie', 0, 700); const other = g.spawn('Zombie', 1, 700); advance(g, 2.2); assert.equal(g.mowers[0].status, 'spent'); assert.equal(g.kills, 2); assert.equal(other.hp, 180);
  g.spawn('Zombie', 0, 54); advance(g, 0.1); assert.equal(g.status, 'lost');
});
test('victory waits for all scheduled zombies to be defeated', () => {
  const g = new Game(); g.schedule = [{ at: 0, type: 'Zombie', row: 0, wave: 1 }]; g.start(); advance(g, 0.1); assert.equal(g.status, 'playing'); assert.equal(g.spawned, 1); g.zombies[0].hp = 0; advance(g, 0.1); assert.equal(g.status, 'won'); assert.equal(g.kills, 1);
});
test('all 3 levels schedule three waves with increasing enemy numbers', () => {
  let previous = 0; for (let level = 1; level <= 3; level++) { const g = new Game(level); assert.ok(g.schedule.length > previous); previous = g.schedule.length; assert.deepEqual([...new Set(g.schedule.map(s => s.wave))], [1,2,3]); assert.ok(g.schedule.every((s, i) => !i || s.at >= g.schedule[i-1].at)); }
});
test('all three levels are winnable after free setup using normal battle economy', () => {
  for (let level = 1; level <= 3; level++) {
    const g = new Game(level, () => 0.5, { mode: 'free' });
    g.plant('SunFlower', 0, 0); advance(g, 5.25);
    for (const s of [...g.suns]) g.collect(s.id);
    g.plant('SunFlower', 1, 0); g.start();
    for (let tick = 0; tick < 6000 && g.status === 'playing'; tick++) {
      for (const s of [...g.suns]) g.collect(s.id);
      if (tick % 4 === 0) {
        for (const z of [...g.zombies].sort((a, b) => a.x - b.x)) {
          if (!g.plants.some(p => p.row === z.row && p.type === 'Peashooter')) g.plant('Peashooter', z.row, 2);
        }
        if (g.plants.filter(p => p.type === 'SunFlower').length < 5 && g.sun >= 100) {
          for (let row = 0; row < 5; row++) g.plant('SunFlower', row, 0);
        }
        if (g.plants.filter(p => p.type === 'Peashooter').length >= 5) {
          for (let row = 0; row < 5; row++) g.plant('Peashooter', row, 3);
        }
        if (g.sun >= 150) for (let row = 0; row < 5; row++) g.plant('WallNut', row, 5);
      }
      g.step(0.05); g.drainEvents();
    }
    assert.equal(g.status, 'won', `level ${level} should be winnable`);
    assert.equal(g.kills, g.schedule.length);
    assert.ok(g.sun >= 0);
  }
});
test('auto pickup collects sky and plant suns once after one second', () => {
  const g = new Game(); g.addSun(300, 200, true); g.addSun(400, 300);
  const ids = g.suns.map(s => s.id); advance(g, 0.9); assert.equal(g.sun, 150);
  advance(g, 0.2); assert.equal(g.sun, 200); assert.equal(g.suns.length, 0);
  ids.forEach(id => assert.equal(g.collect(id), false));
  advance(g, 2); assert.equal(g.sun, 200);
  assert.equal(g.drainEvents().filter(e => e.type === 'collect').length, 2);
});
test('manual pickup remains available and switching on picks up existing sun', () => {
  const g = new Game(); g.autoCollectSun = false; g.addSun(300, 200); g.addSun(400, 300);
  advance(g, 2); assert.equal(g.sun, 150); assert.equal(g.suns.length, 2);
  assert.equal(g.collect(g.suns[0].id), true); assert.equal(g.sun, 175);
  g.autoCollectSun = true; advance(g, 0.1); assert.equal(g.sun, 200); assert.equal(g.suns.length, 0);
});
test('automatic pickup respects pause and terminal game states', () => {
  for (const state of ['paused', 'won', 'lost']) {
    const g = new Game(); g.addSun(300, 200); advance(g, 0.9); g.status = state;
    advance(g, 2); assert.equal(g.sun, 150); assert.equal(g.suns.length, 1);
    if (state === 'paused') { g.resume(); advance(g, 0.2); assert.equal(g.sun, 175); }
  }
});
test('multiple divine water shooters can coexist while battle costs and cooldown remain', () => {
  const g = battle(); g.nextSky = 9999; g.sun = 2500;
  assert.equal(g.plant('DivineWaterShooter', 0, 0).ok, true); assert.equal(g.sun, 1500);
  assert.equal(g.plant('DivineWaterShooter', 1, 0).ok, false);
  advance(g, 60.1);
  assert.equal(g.plant('DivineWaterShooter', 1, 0).ok, true); assert.equal(g.sun, 500);
  assert.equal(g.plants.length, 2);
});
test('one divine water droplet pierces multiple zombies only in its own lane', () => {
  const g = battle(); g.sun = 1000; g.plant('DivineWaterShooter', 0, 0);
  for (const [type, x] of [['Zombie', 420], ['ConeheadZombie', 560], ['BucketheadZombie', 740]]) g.spawn(type, 0, x);
  const neighbor = g.spawn('BucketheadZombie', 1, 560);
  advance(g, 1.5); assert.equal(g.kills, 3); assert.equal(neighbor.hp, 1000);
  assert.equal(g.projectiles.length, 1); assert.equal(g.projectiles[0].water, true);
  advance(g, 1); assert.equal(g.projectiles.length, 0);
});
test('piercing water never damages a surviving target twice with the same droplet', () => {
  const g = battle(); g.sun = 1000; g.plant('DivineWaterShooter', 0, 0);
  const z = g.spawn('Zombie', 0, 400); z.hp = 5000000000;
  advance(g, 1.5); assert.equal(z.hp, 2900000000);
  advance(g, 7); assert.equal(z.hp, 2900000000);
  advance(g, 3); assert.equal(z.hp, 800000000);
});
test('ordinary peas still stop at the first target after piercing support', () => {
  const g = battle(); g.plant('Peashooter', 0, 0);
  const first = g.spawn('BucketheadZombie', 0, 400); const second = g.spawn('BucketheadZombie', 0, 402);
  advance(g, 1.3); assert.equal(first.hp, 980); assert.equal(second.hp, 1000); assert.equal(g.projectiles.length, 0);
});
test('preparation allows filling the entire lawn for free without cooldown', () => {
  const g = new Game(1, Math.random, { mode: 'free' }); g.sun = 0;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 9; col++) assert.equal(g.plant('Repeater', row, col).ok, true);
  assert.equal(g.plants.length, 45); assert.equal(g.sun, 0); assert.deepEqual(g.cooldowns, {});
  assert.equal(g.plant('Repeater', 0, 0).ok, false); assert.equal(g.plant('Repeater', 5, 0).ok, false);
});
test('preparation waits indefinitely and only explicit start activates plants and waves', () => {
  const g = new Game(1, Math.random, { mode: 'free' }); g.plant('SunFlower', 0, 0); g.plant('CherryBomb', 1, 0);
  advance(g, 600);
  assert.equal(g.status, 'ready'); assert.equal(g.time, 0); assert.equal(g.spawned, 0); assert.equal(g.zombies.length, 0);
  assert.equal(g.suns.length, 0); assert.ok(g.plants.every(p => p.age === 0));
  const ids = g.plants.map(p => p.id); g.start();
  assert.deepEqual(g.plants.map(p => p.id), ids);
  advance(g, 0.5); assert.equal(g.plants.length, 2);
  advance(g, 0.6); assert.equal(g.plants.length, 1);
  advance(g, 17); assert.ok(g.zombies.length > 0);
});
test('starting restores normal costs and cooldowns without charging prepared plants', () => {
  const g = new Game(1, Math.random, { mode: 'free' }); g.plant('Peashooter', 0, 0); g.plant('Peashooter', 1, 0);
  g.start(); assert.equal(g.sun, 150); assert.equal(g.plants.length, 2);
  assert.equal(g.plant('Peashooter', 2, 0).ok, true); assert.equal(g.sun, 50);
  g.sun = 100; assert.equal(g.plant('Peashooter', 3, 0).ok, false);
  assert.equal(g.plant('Repeater', 3, 0).ok, false);
});
test('free preparation can fill all 45 cells with divine water shooters', () => {
  const g = new Game(1, Math.random, { mode: 'free' }); g.sun = 0;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 9; col++) assert.equal(g.plant('DivineWaterShooter', row, col).ok, true);
  assert.equal(g.plants.length, 45); assert.equal(g.sun, 0); assert.deepEqual(g.cooldowns, {});
  g.start(); advance(g, 0.1); assert.equal(g.plants.length, 45);
});
const challenge = () => new Game(1, () => 0, { bossChallenge: true });
test('boss challenge waits for manual start, then spawns the stationary boss', () => {
  const g = challenge(); advance(g, 60); assert.equal(g.zombies.length, 0); assert.equal(g.time, 0);
  g.start(); advance(g, 2.9); assert.equal(g.status, 'playing'); assert.equal(g.zombies.length, 0);
  advance(g, 0.2); const boss = g.zombies.find(z => z.isBoss);
  assert.ok(boss); assert.equal(boss.hp, 12000); assert.equal(boss.x, 945);
  advance(g, 2); assert.equal(boss.x, 945);
});
test('boss takes fire from the middle three lanes but not the outside lanes', () => {
  const g = challenge();
  for (let row = 0; row < 5; row++) g.plant('Peashooter', row, 0);
  g.start(); advance(g, 7); const boss = g.zombies.find(z => z.isBoss);
  assert.ok(boss.hp < 12000); assert.deepEqual([...new Set(g.projectiles.map(p => p.row))].sort(), [1, 2, 3]);
  assert.equal(g.canHitRow(boss, 0), false); assert.equal(g.canHitRow(boss, 4), false);
});
test('boss summons reinforcements and enrages exactly once below half health', () => {
  const g = challenge(); g.start(); advance(g, 8.2);
  const boss = g.zombies.find(z => z.isBoss); assert.equal(g.zombies.filter(z => !z.isBoss).length, 2);
  boss.hp = 6000; advance(g, 0.1); assert.equal(boss.enraged, true);
  advance(g, 3.1); assert.equal(g.zombies.filter(z => !z.isBoss).length, 5);
  assert.equal(g.drainEvents().filter(e => e.type === 'boss-enrage').length, 1);
});
test('boss warns before a smash, pause freezes it, and impact damages the marked cell', () => {
  const g = challenge(); g.plant('WallNut', 0, 0); g.start(); advance(g, 13.2);
  const boss = g.zombies.find(z => z.isBoss); assert.ok(boss.mark); assert.equal(g.plants[0].hp, 2400);
  const remaining = boss.mark.remaining; g.pause(); advance(g, 5); assert.equal(boss.mark.remaining, remaining);
  g.resume(); advance(g, 2.1); assert.equal(boss.mark, null); assert.equal(g.plants[0].hp, 600);
});
test('boss defeat cancels future skills but victory waits for surviving reinforcements', () => {
  const g = challenge(); g.start(); advance(g, 8.2); const boss = g.zombies.find(z => z.isBoss); boss.hp = 0;
  advance(g, 0.1); assert.equal(g.bossDefeated, true); assert.equal(g.status, 'playing');
  const remaining = g.zombies.length; advance(g, 10); assert.equal(g.zombies.length, remaining);
  g.zombies.forEach(z => { z.hp = 0; }); advance(g, 0.1); assert.equal(g.status, 'won');
});
test('divine water shooter retains its full damage against the boss', () => {
  const g = challenge(); g.plant('DivineWaterShooter', 2, 0); g.start(); advance(g, 5);
  assert.equal(g.bossDefeated, true); assert.equal(g.status, 'won'); assert.equal(g.kills, 1);
});
test('boss challenge can still be lost when a summoned zombie breaches an exhausted lane', () => {
  const g = challenge(); g.start(); advance(g, 8.2);
  const z = g.zombies.find(z => !z.isBoss); z.x = 40; g.mowers[z.row].status = 'spent';
  advance(g, 0.1); assert.equal(g.status, 'lost');
});
test('adventure requires start and uses ordinary costs, cooldowns and automatic waves', () => {
  const g = new Game();
  assert.equal(g.plant('Peashooter', 0, 0).ok, false);
  assert.equal(g.plants.length, 0); assert.equal(g.sun, 150);
  advance(g, 100); assert.equal(g.time, 0);
  g.start(); assert.equal(g.plant('Peashooter', 0, 0).ok, true);
  assert.equal(g.sun, 50); g.sun = 150;
  assert.equal(g.plant('Peashooter', 1, 0).ok, false);
  advance(g, 18.1); assert.ok(g.spawned > 0); assert.ok(g.zombies.length > 0);
});
test('free mode uses normal waves after preparation and can reach victory', () => {
  const g = new Game(1, () => 0, { mode: 'free' });
  assert.deepEqual(g.schedule, new Game().schedule);
  for (let row = 0; row < 5; row++) assert.equal(g.plant('DivineWaterShooter', row, 0).ok, true);
  advance(g, 300); assert.equal(g.time, 0); assert.equal(g.spawned, 0);
  g.start(); g.sun = 0;
  assert.equal(g.plant('DivineWaterShooter', 0, 1).ok, false);
  advance(g, 18.1); assert.ok(g.spawned > 0);
  advance(g, 200); assert.equal(g.status, 'won'); assert.equal(g.kills, g.schedule.length);
});
test('explicit modes remain independent of legacy boss option and normal economy', () => {
  const normal = new Game(1, Math.random, { mode: 'adventure' }); normal.start();
  assert.equal(normal.plant('DivineWaterShooter', 0, 0).ok, false);
  const boss = new Game(1, Math.random, { mode: 'boss' }); assert.equal(boss.bossChallenge, true); assert.equal(boss.freePlay, false);
  const free = new Game(1, Math.random, { bossChallenge: true, mode: 'free' }); assert.equal(free.freePlay, true); assert.equal(free.bossChallenge, false);
});
test('melon-pult uses 300 sun and 7.5s cooldown; free and boss prep remain free', () => {
  const g = battle(); assert.equal(g.plant('MelonPult', 0, 0).ok, false);
  g.sun = 600; assert.equal(g.plant('MelonPult', 0, 0).ok, true); assert.equal(g.sun, 300);
  assert.equal(g.plant('MelonPult', 0, 1).ok, false); advance(g, 7.6);
  assert.equal(g.plant('MelonPult', 0, 1).ok, true);
  for (const mode of ['free', 'boss']) {
    const prep = new Game(1, Math.random, { mode }); prep.sun = 0;
    assert.equal(prep.plant('MelonPult', 0, 0).ok, true); assert.equal(prep.plant('MelonPult', 0, 1).ok, true);
    advance(prep, 120); assert.equal(prep.projectiles.length, 0); assert.equal(prep.time, 0);
  }
});
const melonBattle = () => { const g = battle(); g.sun = 1000; g.plant('MelonPult', 2, 0); g.plants[0].timer = 999; return g; };
test('melon arcs above its path, hits moving nearest same-lane target, and splashes neighbors once', () => {
  const g = melonBattle();
  const target = g.spawn('BucketheadZombie', 2, 540);
  const behind = g.spawn('BucketheadZombie', 2, 590);
  const neighbor = g.spawn('BucketheadZombie', 1, 530);
  const otherRow = g.spawn('BucketheadZombie', 0, 540);
  const far = g.spawn('BucketheadZombie', 3, 800);
  g.fire(g.plants[0]); const projectile = g.projectiles[0];
  assert.equal(projectile.targetId, target.id); advance(g, .3);
  assert.ok(projectile.y < projectile.startY); assert.equal(target.hp, 1000);
  advance(g, 1.2);
  assert.equal(target.hp, 920); assert.equal(behind.hp, 974); assert.equal(neighbor.hp, 974);
  assert.equal(otherRow.hp, 1000); assert.equal(far.hp, 1000); assert.equal(g.projectiles.length, 0);
  advance(g, 1); assert.equal(target.hp, 920);
  assert.equal(g.drainEvents().filter(e => e.type === 'melon-impact').length, 1);
});
test('melon does not launch at other rows or zombies behind the plant', () => {
  const g = melonBattle(); g.spawn('Zombie', 1, 500); g.spawn('Zombie', 2, 160);
  g.plants[0].timer = 0; advance(g, .1); assert.equal(g.projectiles.length, 0);
});
test('airborne melon freezes while paused and still lands if its plant is shoveled', () => {
  const g = melonBattle(); const target = g.spawn('BucketheadZombie', 2, 600); g.fire(g.plants[0]); advance(g, .2);
  g.pause(); const snapshot = JSON.stringify(g.projectiles); advance(g, 3); assert.equal(JSON.stringify(g.projectiles), snapshot);
  g.resume(); g.shovel(2, 0); advance(g, 2); assert.equal(target.hp, 920);
});
test('melon keeps last landing point after target dies and never retargets another row', () => {
  const g = melonBattle(); const target = g.spawn('Zombie', 2, 540); const neighbor = g.spawn('Zombie', 1, 550);
  g.fire(g.plants[0]); advance(g, .2); target.hp = 0; advance(g, 1.3);
  assert.equal(neighbor.hp, 154); assert.equal(g.projectiles.length, 0); assert.equal(g.kills, 1);
});
test('melon attacks boss from middle lanes without double-counting direct and splash damage', () => {
  const g = challenge(); g.plant('MelonPult', 1, 0); g.plants[0].timer = 999; g.start(); advance(g, 3.1);
  const boss = g.zombies.find(z => z.isBoss); g.fire(g.plants[0]); advance(g, 1.5);
  assert.equal(boss.hp, 11920);
});

test('banana costs 150 sun with a 7.5s cooldown and waits for a target in front', () => {
  const g = battle(); g.nextSky = 9999;
  assert.ok(g.plant('Banana', 2, 2).ok);
  assert.equal(g.sun, 0); assert.equal(g.cooldowns.Banana, 7.5);
  g.sun = 150;
  assert.equal(g.plant('Banana', 2, 3).ok, false);
  g.spawn('Zombie', 2, 200); g.spawn('Zombie', 1, 580);
  advance(g, 7.6);
  assert.equal(g.projectiles.length, 0);
  assert.ok(g.plant('Banana', 2, 3).ok);
});

test('banana pierces every target once per pass, curves back and fires again', () => {
  const g = battle(); g.plant('Banana', 2, 0);
  const near = g.spawn('BucketheadZombie', 2, 360);
  const far = g.spawn('BucketheadZombie', 2, 840);
  const adjacent = g.spawn('Zombie', 1, 500);
  advance(g, 1.4);
  const blade = g.projectiles[0];
  assert.ok(blade.boomerang && !blade.returning && blade.y < blade.startY);
  assert.deepEqual([near.hp, far.hp, adjacent.hp], [970, 970, 180]);
  const outwardX = blade.x;
  advance(g, 1.5);
  assert.ok(blade.returning && blade.x < outwardX && blade.y > blade.startY);
  assert.deepEqual([near.hp, far.hp, adjacent.hp], [970, 940, 180]);
  advance(g, .8);
  assert.equal(blade.x, blade.startX);
  assert.equal(g.projectiles.length, 0);
  assert.deepEqual([near.hp, far.hp, adjacent.hp], [940, 940, 180]);
  advance(g, .5);
  assert.equal(g.projectiles.length, 1);
  assert.notEqual(g.projectiles[0].id, blade.id);
});

test('return flight freezes on pause, hits newly encountered enemies and ends after shoveling', () => {
  const g = battle(); g.plant('Banana', 0, 8);
  const edge = g.spawn('Zombie', 0, 1075);
  advance(g, 1.1);
  assert.ok(g.projectiles[0].returning);
  const late = g.spawn('Zombie', 0, 930);
  g.pause(); const snapshot = JSON.stringify(g.projectiles);
  advance(g, 5); assert.equal(JSON.stringify(g.projectiles), snapshot);
  g.resume(); g.shovel(0, 8); advance(g, 1);
  assert.equal(edge.hp, 120); assert.equal(late.hp, 150);
  assert.equal(g.projectiles.length, 0);
});

test('bananas in free preparation wait for battle and only middle lanes can hit the boss', () => {
  const g = challenge(); g.sun = 0;
  for (let row = 0; row < 5; row++) assert.ok(g.plant('Banana', row, 0).ok);
  advance(g, 10); assert.equal(g.projectiles.length, 0);
  g.start(); advance(g, 3.2);
  assert.deepEqual(g.projectiles.map(b => b.row), [1, 2, 3]);
  advance(g, 3.1);
  assert.equal(g.zombies[0].hp, 12000 - 3 * 60);
  assert.equal(g.projectiles.length, 0);
});

function fusedBattle(a, b, col = 0) {
  const g = new Game(1, () => .5, { mode: 'free' });
  g.nextSky = 9999; g.autoCollectSun = false;
  assert.ok(g.plant(a, 2, col).ok);
  assert.ok(g.fuse(b, 2, col).ok);
  g.start();
  return g;
}

test('all 36 pairs work in both orders with identical abilities, stats and first volley', () => {
  assert.equal(FUSIONS.length, 45);
  assert.equal(new Set(FUSIONS.map(f => f.name)).size, 45);
  for (const [i, a] of PLANTS.entries()) {
    for (const b of PLANTS.slice(i + 1)) {
      const recipe = fusionFor(a.id, b.id);
      assert.ok(recipe?.description);
      assert.equal(recipe, fusionFor(b.id, a.id));
      const volleys = [];
      for (const [first, second] of [[a,b], [b,a]]) {
        const g = fusedBattle(first.id, second.id);
        assert.equal(g.plants.length, 1);
        const p = g.plants[0];
        assert.equal(p.maxHp, a.hp + b.hp);
        assert.equal(p.fusion, recipe);
        assert.equal(g.sun, 150);
        assert.deepEqual(g.cooldowns, {});
        g.spawn('BucketheadZombie', 2, 960);
        advance(g, .65);
        const shots = [a,b].filter(d => d.interval);
        const expected = shots.reduce((n,d) => n + (d.id === 'Repeater' || recipe.volley ? 2 : 1), 0);
        assert.equal(g.projectiles.length, expected, recipe.name);
        if (recipe.types.includes('Banana')) assert.ok(g.projectiles.some(s => s.boomerang && !s.water));
        if (recipe.types.includes('SnowPea')) assert.ok(g.projectiles.some(s => s.ice));
        if (recipe.types.includes('DivineWaterShooter')) assert.ok(g.projectiles.some(s => s.water && s.piercing));
        if (recipe.types.includes('MelonPult')) assert.ok(g.projectiles.some(s => s.melon));
        volleys.push(g.projectiles);
        advance(g, 4.55);
        if (recipe.sun) assert.equal(g.suns.length, 1);
        if (recipe.bomb) {
          const enemy = g.spawn('BucketheadZombie', 1, 240);
          advance(g, 1.1);
          assert.ok(enemy.hp <= 0 && p.hp > 0);
        }
      }
      assert.deepEqual(volleys[0], volleys[1], recipe.name);
    }
  }
});

test('fusion is atomic, preserves damage and running timers, charges only the added seed', () => {
  const g = battle(); g.nextSky = 9999;
  g.plant('SunFlower', 1, 1); advance(g, 4);
  const p = g.plants[0]; p.hp -= 80;
  const rejected = (type, row, col) => {
    const before = JSON.stringify(g);
    assert.equal(g.fuse(type, row, col).ok, false);
    assert.equal(JSON.stringify(g), before);
  };
  rejected('Banana', 1, 1);
  g.sun = 500;
  rejected('SunFlower', 1, 1); rejected('unknown', 1, 1); rejected('Banana', 1, 9);
  rejected('Banana', 1, 0); rejected('Banana', 1.5, 1);
  g.pause(); rejected('Banana', 1, 1); g.resume();
  g.plant('Banana', 1, 2); rejected('Banana', 1, 1);
  assert.equal(g.fuse('Peashooter', 1, 1).ok, true);
  assert.equal(g.sun, 250);
  assert.equal(g.cooldowns.Peashooter, 5);
  assert.equal(p.hp, 520); assert.equal(p.maxHp, 600);
  rejected('WallNut', 1, 1);
  advance(g, 1.1); assert.equal(g.suns.length, 1);
  assert.ok(g.shovel(1, 1)); assert.equal(g.plants.includes(p), false);
  assert.equal(g.sun, 250);
  for (const status of ['won','lost']) { g.status = status; rejected('WallNut', 1, 2); }
});

test('solar banana produces on its own clock, including while shooting', () => {
  const g = fusedBattle('Banana','SunFlower');
  const z = g.spawn('BucketheadZombie', 2, 700);
  advance(g, 5.1); assert.equal(g.suns.length, 1); assert.ok(z.hp <= 940);
  advance(g, 12); assert.equal(g.suns.length, 2); assert.ok(z.hp <= 760);
  assert.equal(g.collect(g.suns[0].id), true); assert.equal(g.sun, 175);
});

test('wall hybrids heal up to max or retaliate on each bite while shooting', () => {
  const garden = fusedBattle('WallNut','SunFlower');
  const wall = garden.plants[0]; wall.hp = 2600;
  advance(garden, 5.1); assert.equal(wall.hp, 2700); assert.equal(garden.suns.length, 1);
  const g = fusedBattle('WallNut','Peashooter');
  const z = g.spawn('BucketheadZombie', 2, 230);
  advance(g, .45); assert.equal(g.plants[0].hp, 2660); assert.equal(z.hp, 940);
});

test('cherry waits for proximity, pauses, detonates once, awards sun and rearms', () => {
  const g = fusedBattle('CherryBomb','SunFlower');
  advance(g, 3); assert.equal(g.plants.length, 1);
  const z = g.spawn('BucketheadZombie', 1, 270);
  const far = g.spawn('Zombie', 0, 270);
  advance(g, .5); g.pause(); const before = JSON.stringify(g);
  advance(g, 2); assert.equal(JSON.stringify(g), before); g.resume();
  advance(g, .6);
  assert.equal(g.kills, 1); assert.ok(z.hp <= 0); assert.equal(far.hp, 180);
  assert.equal(g.suns.length, 2); assert.equal(g.plants.length, 1);
  g.schedule = []; // Keep the surviving zombie in play, with no scheduled waves.
  const second = g.spawn('Zombie', 3, 260); second.speed = 0;
  advance(g, 24); assert.equal(second.hp, 180);
  advance(g, 2.2); assert.ok(second.hp <= 0);
  assert.equal(g.drainEvents().filter(e => e.type === 'explode').length, 2);
});

test('ice transfers to a returning banana and to melon splash in adjacent rows', () => {
  const g = fusedBattle('SnowPea','Banana');
  g.plants[0].timer = 99;
  const z = g.spawn('BucketheadZombie', 2, 500);
  advance(g, 1); assert.equal(z.hp, 970); assert.ok(z.slow > 4);
  z.slow = 0; advance(g, 2.6); assert.equal(z.hp, 940); assert.ok(z.slow > 4);
  const m = fusedBattle('MelonPult','SnowPea');
  const direct = m.spawn('BucketheadZombie', 2, 510);
  const side = m.spawn('Zombie', 1, 510);
  advance(m, 1.25);
  assert.equal(side.hp, 154); assert.ok(side.slow > 4 && direct.slow > 4);
});

test('melon banana splashes on both passes, twin bananas and tri-peas fire full volleys', () => {
  const g = fusedBattle('Banana','MelonPult');
  const z = g.spawn('BucketheadZombie', 2, 540);
  const side = g.spawn('Zombie', 1, 510);
  advance(g, 3.5);
  assert.equal(z.hp, 860); assert.equal(side.hp, 180 - 26 * 3);
  const twins = fusedBattle('Repeater','Banana');
  const t = twins.spawn('BucketheadZombie', 2, 430);
  advance(twins, 1.55); assert.equal(t.hp, 900);
  const triple = fusedBattle('Peashooter','Repeater');
  const a = triple.spawn('BucketheadZombie', 2, 430);
  advance(triple, 1.55); assert.equal(a.hp, 910);
});

test('divine hybrids grant piercing or a separate returning water shot', () => {
  const g = fusedBattle('DivineWaterShooter','SnowPea');
  g.plants[0].timer = 99;
  const targets = [350,520].map(x => g.spawn('Zombie', 2, x));
  advance(g, 1.6); assert.ok(targets.every(z => z.hp === 160 && z.slow > 0));
  const b = fusedBattle('Banana','DivineWaterShooter');
  b.spawn('Zombie', 2, 600);
  advance(b, 2.1);
  assert.ok(b.projectiles.some(s => s.water && s.returning));
  const late = b.spawn('BucketheadZombie', 2, 650);
  advance(b, 1.5); assert.ok(late.hp <= 0); assert.equal(b.projectiles.length, 0);
});

test('a mixed fusion formation survives all free waves and a merged boss lane can win', () => {
  const g = new Game(1, () => .5, { mode: 'free' });
  for (let row = 0; row < 5; row++) {
    g.plant('Banana', row, 0); g.fuse('SnowPea', row, 0);
    g.plant('WallNut', row, 5); g.fuse('SunFlower', row, 5);
  }
  g.start(); advance(g, 210); assert.equal(g.status, 'won'); assert.equal(g.kills, g.schedule.length);
  const boss = challenge(); boss.plant('Banana', 1, 0); boss.fuse('DivineWaterShooter', 1, 0);
  boss.start(); advance(boss, 6); assert.equal(boss.status, 'won');
});

test('two peas self-fuse with normal repeater timing, cost and damage', () => {
  const g = battle(); g.sun = 200; g.nextSky = 9999;
  g.plant('Peashooter', 2, 0);
  assert.equal(g.fuse('Peashooter', 2, 0).ok, false);
  assert.equal(g.sun, 100);
  advance(g, 5.1);
  assert.ok(g.fuse('Peashooter', 2, 0).ok);
  assert.equal(g.sun, 0);
  assert.equal(g.cooldowns.Peashooter, 5);
  assert.equal(g.plants[0].type, 'Repeater');
  assert.equal(g.plants[0].maxHp, 600);
  const enemy = g.spawn('BucketheadZombie', 2, 400);
  advance(g, .1); assert.equal(g.projectiles.length, 1);
  advance(g, .2); assert.equal(g.projectiles.length, 2);
  advance(g, .9); assert.equal(enemy.hp, 960);
  advance(g, 1.4); assert.equal(enemy.hp, 920);
  assert.equal(g.fuse('WallNut', 2, 0).ok, false);
});

for (const def of PLANTS) {
  test(`self fusion: ${def.id} checks resources and cooldown for both planting paths`, () => {
    const g = new Game(1, Math.random, {mode:'free'});
    g.nextSky = 9999; g.sun = 0;
    assert.ok(g.plant(def.id, 2, 0).ok);
    g.start();
    assert.equal(g.fuse(def.id, 2, 0).ok, false);
    g.sun = def.cost * 4;
    assert.ok(g.fuse(def.id, 2, 0).ok);
    const p = g.plants[0];
    assert.equal(p.hp, def.hp*2);
    assert.equal(p.fusion, fusionFor(def.id,def.id));
    assert.equal(g.sun, def.cost*3);
    assert.equal(g.cooldowns[def.id], def.cooldown);
    assert.equal(g.plant(def.id, 2, 1, true).ok, false);
    assert.equal(g.sun, def.cost*3);
    const direct = battle();
    direct.sun = 2 * def.cost - 1;
    assert.equal(direct.plant(def.id,0,0,true).ok,false);
    assert.deepEqual(direct.cooldowns,{});
    direct.sun++;
    assert.ok(direct.plant(def.id,0,0,true).ok);
    assert.equal(direct.sun,0); assert.equal(direct.cooldowns[def.id],def.cooldown);
    assert.equal(direct.plants[0].fusion,p.fusion);
    assert.equal(direct.plants[0].hp,p.hp);
    assert.equal(direct.plants.length,1);
  });
}

test('double sun produces 50 at 5 and 20 seconds, with no extra pulses', () => {
  const g = fusedBattle('SunFlower','SunFlower');
  advance(g,4.9); assert.equal(g.suns.length,0);
  advance(g,.2); assert.equal(g.suns.length,2);
  g.suns.slice().forEach(s=>g.collect(s.id)); assert.equal(g.sun,200);
  advance(g,14.8); assert.equal(g.suns.length,0);
  advance(g,.2); assert.equal(g.suns.length,2);
});

test('armored nut halves bite and boss damage and retaliates', () => {
  const g = fusedBattle('WallNut','WallNut');
  const z=g.spawn('Zombie',2,230); advance(g,.1);
  assert.equal(z.hp,140); assert.equal(g.plants[0].hp,4780);
  const boss = challenge();
  boss.plant('WallNut',2,0,true); boss.start(); advance(boss,15.3);
  assert.equal(boss.plants[0].hp,3900);
});

test('snow twin fires two shots with seven seconds of slow, repeater upgrade fires four', () => {
  for (const [type,count] of [['SnowPea',2],['Repeater',4]]) {
    const g=fusedBattle(type,type);
    const z=g.spawn('BucketheadZombie',2,610);
    advance(g,1.1); assert.equal(g.projectiles.length,count);
    advance(g,1.2); assert.equal(z.hp,1000-count*20);
    if (type==='SnowPea') assert.ok(z.slow>6 && z.slow<=7);
  }
});

test('double cherry blasts a larger area, survives, and respects rearm time', () => {
  const g=fusedBattle('CherryBomb','CherryBomb',3);
  const x=g.plants[0].x;
  const z=g.spawn('BucketheadZombie',0,x+165); z.hp=4000;
  const far=g.spawn('Zombie',4,x+300);
  advance(g,1.1);
  assert.equal(z.hp,400); assert.equal(far.hp,180);
  assert.equal(g.plants.length,1); assert.ok(g.plants[0].rearm > 24);
  advance(g,5); assert.equal(z.hp,400);
});

test('three-lane water aims off-center and clamps lanes at the edges', () => {
  for (const row of [0,2,4]) {
    const g = battle(); g.sun=2000; g.plant('DivineWaterShooter',row,0,true);
    const near = row===4 ? 3 : row+1;
    g.spawn('Zombie',near,800);
    advance(g,.5);
    const reach=[row-1,row,row+1].filter(n=>n>=0 && n<5);
    assert.deepEqual(g.projectiles.map(s=>s.row).sort(),reach);
    for (let i=0;i<5;i++) g.spawn('BucketheadZombie',i,610);
    advance(g,1.2);
    assert.equal(g.kills,reach.length+1);
    assert.ok(g.zombies.every(z=>!reach.includes(z.row)));
  }
});

test('giant melon doubles both damage components without hitting the main target twice', () => {
  const g=fusedBattle('MelonPult','MelonPult');
  const z=g.spawn('BucketheadZombie',2,550);
  const side=g.spawn('Zombie',3,570);
  advance(g,1.5); assert.equal(z.hp,840); assert.equal(side.hp,128);
});

test('golden banana travels two opposing arcs, each piercing twice', () => {
  const g=fusedBattle('Banana','Banana');
  const zombies=[480,780].map(x=>g.spawn('BucketheadZombie',2,x));
  advance(g,1.1);
  const [a,b]=g.projectiles;
  assert.ok(a.y<a.startY && b.y>b.startY);
  advance(g,2.65);
  assert.ok(zombies.every(z=>z.hp===880));
  assert.equal(g.projectiles.length,0);
});
