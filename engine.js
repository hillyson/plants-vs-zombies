(function (root) {
  'use strict';
  const GRID = { x: 150, y: 80, cellWidth: 82, cellHeight: 98, rows: 5, cols: 9 };
  const PLANTS = [
    { id: 'SunFlower', name: '向日葵', cost: 50, cooldown: 5, hp: 300, role: '阳光生产', description: '每隔 15 秒生产 25 点阳光。先种两列，才能从容面对后面的战斗。', color: '#e5ad32' },
    { id: 'Peashooter', name: '豌豆射手', cost: 100, cooldown: 5, hp: 300, interval: 1.4, role: '基础攻击', description: '向所在行发射豌豆，每颗造成 20 点伤害。可靠的庭院守护者。', color: '#70a942' },
    { id: 'WallNut', name: '坚果墙', cost: 50, cooldown: 15, hp: 2400, role: '坚实防御', description: '拥有 2400 点生命，为后排的植物争取宝贵的输出时间。', color: '#bc8652' },
    { id: 'SnowPea', name: '寒冰射手', cost: 175, cooldown: 5, hp: 300, interval: 1.5, role: '冰冻减速', description: '冰豌豆造成 20 点伤害，并让僵尸移动和啃食速度降低 50%，持续 5 秒。', color: '#7eaeb8' },
    { id: 'Repeater', name: '双发射手', cost: 200, cooldown: 5, hp: 300, interval: 1.4, role: '双倍火力', description: '连续发射两颗豌豆，用双倍火力应对更难缠的僵尸。', color: '#468455' },
    { id: 'CherryBomb', name: '樱桃炸弹', cost: 150, cooldown: 25, hp: 300, role: '范围爆破', description: '种下 1 秒后爆炸，对周围 3×3 区域的僵尸造成 1800 点伤害。', color: '#c26754' },
    { id: 'DivineWaterShooter', name: '神水滴射手', cost: 1000, cooldown: 60, hp: 300, interval: 9.99, damage: 2100000000, piercing: true, sprite: 'assets/DivineWaterShooter.png', role: '神级穿透', description: '种植数量不限。每 9.99 秒发射一颗神水滴，沿本行无限穿透，每次命中造成 21 亿伤害。种下后可立即迎敌，保护好这位强力伙伴！', color: '#55bed5' },
    { id: 'MelonPult', name: '西瓜投手', cost: 300, cooldown: 7.5, hp: 300, interval: 3, damage: 80, splash: 26, lobbed: true, sprite: 'assets/MelonPult.png', role: '抛投溅射', description: '每 3 秒向本行最近的僵尸抛出西瓜，直接命中造成 80 点伤害，并对落点附近三行的其他僵尸造成 26 点溅射伤害。', color: '#77a442' },
    { id: 'Banana', name: '香蕉', cost: 150, cooldown: 7.5, hp: 300, interval: 3.5, damage: 30, boomerang: true, sprite: 'assets/Banana.png', role: '回旋穿透', description: '每 3.5 秒掷出一枚香蕉回旋镖，穿过本行的僵尸后从场地右侧飞回。每只僵尸去程和回程各受 30 点伤害。', color: '#ffc32e' }
  ];
  const byType = new Map(PLANTS.map(def => [def.id, def]));
  // Ordered by the seed bank. The same recipe drives combat, previews and the field sprite.
  const fusionNames = {
    SunFlower: { Peashooter: '向阳豆炮', WallNut: '暖阳坚盾', SnowPea: '雪日葵', Repeater: '双响葵', CherryBomb: '花火葵', DivineWaterShooter: '日光甘露', MelonPult: '朝阳瓜田', Banana: '金蕉向日葵' },
    Peashooter: { WallNut: '坚果炮台', SnowPea: '冰霜豆荚', Repeater: '三连豆炮', CherryBomb: '樱桃豆雷', DivineWaterShooter: '穿心水豆', MelonPult: '爆浆瓜豆', Banana: '回旋豆荚' },
    WallNut: { SnowPea: '冰晶坚盾', Repeater: '双管堡垒', CherryBomb: '爆裂坚果', DivineWaterShooter: '水晶壁垒', MelonPult: '重甲瓜炮', Banana: '坚果蕉盾' },
    SnowPea: { Repeater: '极寒双枪', CherryBomb: '霜樱地雷', DivineWaterShooter: '冰川水滴', MelonPult: '冰镇西瓜', Banana: '冰弧飞蕉' },
    Repeater: { CherryBomb: '双响樱雷', DivineWaterShooter: '双星水滴', MelonPult: '连发瓜炮', Banana: '双月飞蕉' },
    CherryBomb: { DivineWaterShooter: '深水樱雷', MelonPult: '樱火瓜炮', Banana: '爆破飞蕉' },
    DivineWaterShooter: { MelonPult: '浪花瓜炮', Banana: '潮汐飞蕉' },
    MelonPult: { Banana: '瓜雨飞蕉' }
  };
  const FUSIONS = [];
  for (const a of PLANTS) for (const b of PLANTS) {
    const name = fusionNames[a.id]?.[b.id];
    if (!name) continue;
    const types = [a.id, b.id];
    const has = type => types.includes(type);
    const traits = [];
    const bomb = has('CherryBomb'), sun = has('SunFlower'), armor = has('WallNut');
    const attackPair = !!(a.interval && b.interval);
    const frost = attackPair && has('SnowPea');
    const volley = attackPair && has('Repeater') && !has('Peashooter');
    const pierce = has('DivineWaterShooter') && (has('Peashooter') || has('SnowPea'));
    const splash = attackPair && has('MelonPult') && !frost && !volley;
    const tidal = has('DivineWaterShooter') && has('Banana');
    const power = attackPair && has('Peashooter') && !pierce && !splash;
    if (bomb) traits.push('敌人进入周围 3×3 区域后，蓄力 1 秒造成 1800 点范围伤害。自身保留，25 秒后重新布雷。');
    if (sun && armor) traits.push('每次产出阳光时为自己恢复 150 点生命。');
    if (sun && bomb) traits.push('每次爆炸额外产出 50 阳光。');
    if (sun && !armor && !bomb) traits.push('一边攻击一边产光，首次 5 秒，之后每 12 秒产出 25 阳光。');
    if (armor && !sun) traits.push('每次被啃咬时反伤 40 点。');
    if (frost) traits.push(has('Banana') ? '冰豌豆和回旋镖都能减速 5 秒，回程可再次减速。' : has('MelonPult') ? '冰豌豆、西瓜和溅射都能减速 5 秒。' : '双方的攻击都能减速 5 秒。');
    if (volley) traits.push('搭档也能双发，第二发紧随第一发。');
    if (pierce) traits.push('豌豆也能穿透整行。');
    if (splash) traits.push('搭档每次命中也会对周围目标造成 26 点溅射。');
    if (tidal) traits.push('神水滴也沿弧线折返，往返各穿透一次。');
    if (power) traits.push('每次直接命中额外造成 10 点伤害。');
    FUSIONS.push({ name, types, maxHp: a.hp + b.hp, description: traits.join(''), bomb, sun, armor, frost, volley, pierce, splash, tidal, power });
  }
  const upgrades = {
    SunFlower: { name: '双阳葵', role: '双倍产光', doubleSun: true, description: '首次 5 秒，之后每 15 秒同时产出两颗阳光，共 50 点。' },
    Peashooter: { name: '双发射手', role: '双倍火力', upgrade: 'Repeater', description: '每轮连射两颗豌豆，每颗造成 20 点伤害。' },
    WallNut: { name: '铁甲坚果', role: '硬壳减伤', armor: true, fortified: true, description: '4800 点生命，啃咬和僵王砸击伤害减半。每次被啃咬时反伤 40 点。' },
    SnowPea: { name: '霜晶双荚', role: '双发寒流', shots: 2, freeze: 7, description: '每轮连射两颗冰豌豆，每颗造成 20 点伤害，减速延长至 7 秒。' },
    Repeater: { name: '四重豆荚', role: '四连射', shots: 4, description: '每 1.4 秒连射四颗豌豆，每颗造成 20 点伤害。' },
    CherryBomb: { name: '烈焰双樱', role: '重型地雷', bomb: true, radius: 2, blastDamage: 3600, description: '周围 5×5 区域有敌人时蓄力 1 秒，造成 3600 点范围伤害。25 秒后重新布雷。' },
    DivineWaterShooter: { name: '三川神露', role: '三路穿透', lanes: 3, description: '本行或相邻行有敌人时，每 9.99 秒向这三行各发射一颗穿透神水滴，边行覆盖两行。' },
    MelonPult: { name: '巨藤瓜王', role: '重型溅射', damage: 160, splashDamage: 52, description: '每 3 秒抛投巨瓜，直击造成 160 点伤害，落点附近三行的其他敌人受到 52 点溅射伤害。' },
    Banana: { name: '双弧金蕉', role: '双轨回旋', shots: 2, reverseArc: true, description: '每轮掷出两枚弧线相反的回旋镖，每枚往返各造成 30 点伤害，单个目标最多受到 120 点伤害。' }
  };
  for (const def of PLANTS) {
    FUSIONS.push({ ...upgrades[def.id], self: true, types: [def.id, def.id], maxHp: 2 * def.hp });
  }
  const fusionFor = (a, b) => FUSIONS.find(({ types: [x, y] }) => (x === a && y === b) || (x === b && y === a));
  const newAbility = type => ({ type, timer: type === 'SunFlower' ? 5 : 0.35, burst: 0 });
  const ZOMBIES = { Zombie: { hp: 180, speed: 11 }, ConeheadZombie: { hp: 460, speed: 10 }, BucketheadZombie: { hp: 1000, speed: 9 }, Zomboss: { hp: 12000, speed: 0 } };
  class Game {
    constructor(level = 1, random = Math.random, { bossChallenge = false, mode = bossChallenge ? 'boss' : 'adventure' } = {}) {
      this.level = Math.max(1, Math.min(3, level)); this.random = random; this.status = 'ready'; this.time = 0; this.sun = 150;
      this.mode = ['adventure', 'free', 'boss'].includes(mode) ? mode : 'adventure';
      this.bossChallenge = this.mode === 'boss'; this.freePlay = this.mode === 'free'; this.bossDefeated = false;
      this.plants = []; this.zombies = []; this.projectiles = []; this.suns = []; this.events = []; this.cooldowns = {}; this.kills = 0; this.sequence = 0;
      this.mowers = Array.from({ length: 5 }, (_, row) => ({ id: this.id(), row, x: 110, status: 'ready' }));
      this.nextSky = 3; this.spawned = 0; this.wave = 0; this.autoCollectSun = true;
      this.schedule = [];
      if (this.bossChallenge) {
        this.schedule.push({ at: 3, row: 2, type: 'Zomboss', wave: 1 });
        return;
      }
      for (let wave = 0; wave < 3; wave++) {
        const count = 4 + wave * 2 + (this.level - 1) * 2;
        for (let n = 0; n < count; n++) {
          const type = (this.level > 1 && wave > 0 && n % 4 === 0) ? 'BucketheadZombie' : ((wave > 0 || this.level > 1) && n % 3 === 1 ? 'ConeheadZombie' : 'Zombie');
          this.schedule.push({ at: 18 + wave * 44 + n * 4.5, row: (n + wave * 2) % 5, type, wave: wave + 1 });
        }
      }
    }
    id() { return ++this.sequence; }
    emit(type, data = {}) { this.events.push({ type, ...data }); }
    drainEvents() { return this.events.splice(0); }
    center(row, col) { return { x: GRID.x + col * GRID.cellWidth + GRID.cellWidth / 2, y: GRID.y + row * GRID.cellHeight + GRID.cellHeight / 2 }; }
    start() { if (this.status === 'ready') { this.status = 'playing'; this.emit('start'); } }
    pause() { if (this.status === 'playing') this.status = 'paused'; }
    resume() { if (this.status === 'paused') this.status = 'playing'; }
    seedCheck(type, row, col, pair = false) {
      if (!['ready', 'playing'].includes(this.status)) return { ok: false, reason: '请先继续游戏' };
      if (this.mode === 'adventure' && this.status === 'ready') return { ok: false, reason: '请先开始冒险，再收集阳光、种植防守' };
      const def = byType.get(type);
      if (!def || !Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= GRID.rows || col < 0 || col >= GRID.cols) return { ok: false, reason: '请在草坪内种植' };
      if (def.limit && this.plants.filter(p => p.type === type || p.partner?.type === type).length >= def.limit) return { ok: false, reason: `${def.name}全场只能种植${def.limit}株` };
      if (this.status === 'playing') {
        if (this.sun < def.cost * (pair ? 2 : 1)) return { ok: false, reason: '阳光不足，先收集一些阳光吧' };
        if ((this.cooldowns[type] || 0) > 0) return { ok: false, reason: '种子正在冷却，请稍等' };
      }
      return { ok: true };
    }
    spendSeed(type, pair = false) {
      if (this.status !== 'playing') return;
      const def = byType.get(type);
      this.sun -= def.cost * (pair ? 2 : 1);
      this.cooldowns[type] = def.cooldown;
    }
    plant(type, row, col, pair = false) {
      const check = this.seedCheck(type, row, col, pair);
      if (!check.ok) return check;
      if (this.plants.some(p => p.row === row && p.col === col)) return { ok: false, reason: '这里已经有植物啦' };
      this.spendSeed(type, pair);
      const hp = byType.get(type).hp;
      const p = { id: this.id(), ...newAbility(type), row, col, ...this.center(row, col), hp, maxHp: hp, age: 0 };
      this.plants.push(p);
      if (pair) this.applyFusion(p, type, fusionFor(type, type));
      else this.emit('plant', { plant: p });
      return { ok: true };
    }
    fuse(type, row, col) {
      const check = this.seedCheck(type, row, col);
      if (!check.ok) return check;
      const p = this.plants.find(p => p.row === row && p.col === col && p.hp > 0);
      if (!p) return { ok: false, reason: '请先种下第一株植物' };
      if (p.fusion) return { ok: false, reason: '每株只能合成一次' };
      const recipe = fusionFor(p.type, type);
      if (!recipe) return { ok: false, reason: '没有对应的合成配方' };
      this.spendSeed(type);
      this.applyFusion(p, type, recipe);
      return { ok: true };
    }
    applyFusion(p, type, recipe) {
      p.fusion = recipe;
      if (recipe.upgrade) p.type = recipe.upgrade;
      else if (!recipe.self) p.partner = newAbility(type);
      p.hp += byType.get(type).hp;
      p.maxHp = recipe.maxHp;
      if (recipe.bomb) {
        p.rearm = 0;
        p.fuseTime = 0;
      }
      this.emit('fusion', { x: p.x, y: p.y, name: recipe.name });
    }
    shovel(row, col) {
      if (!['ready', 'playing'].includes(this.status)) return false;
      const p = this.plants.find(p => p.row === row && p.col === col);
      if (!p) return false;
      this.plants = this.plants.filter(a => a !== p); this.emit('shovel', { x: p.x, y: p.y }); return true;
    }
    addSun(x, y, fromSky = false) {
      this.suns.push({ id: this.id(), x, y: fromSky ? -30 : y - 25, targetY: y, age: 0, value: 25 });
    }
    collect(id) {
      if (!['ready', 'playing'].includes(this.status)) return false;
      const s = this.suns.find(s => s.id === id); if (!s) return false;
      this.sun += s.value; this.suns = this.suns.filter(a => a !== s); this.emit('collect', { x: s.x, y: s.y }); return true;
    }
    spawn(type, row, x = 1030) {
      const d = ZOMBIES[type]; const z = { id: this.id(), type, row, x, y: this.center(row, 0).y, hp: d.hp, maxHp: d.hp, speed: d.speed + (this.level - 1) * 1.4, slow: 0, bite: 0, attacking: false };
      if (type === 'Zomboss') {
        Object.assign(z, { isBoss: true, x: 945, row: 2, y: this.center(2, 0).y, speed: 0, summonTimer: 5, smashTimer: 10, summonCount: 0, mark: null, enraged: false });
        this.emit('boss-arrival');
      }
      this.zombies.push(z); return z;
    }
    canHitRow(zombie, row) { return zombie.isBoss ? Math.abs(zombie.row - row) <= 1 : zombie.row === row; }
    updateBoss(boss, dt) {
      if (!boss.enraged && boss.hp <= boss.maxHp / 2) {
        boss.enraged = true; boss.summonTimer = Math.min(boss.summonTimer, 3); this.emit('boss-enrage');
      }
      const elapsed = dt * (boss.slow > 0 ? 0.5 : 1);
      boss.summonTimer -= elapsed;
      if (boss.summonTimer <= 0) {
        const count = boss.enraged ? 3 : 2;
        for (let i = 0; i < count && this.zombies.length < 35; i++) {
          const n = boss.summonCount++;
          this.spawn(boss.enraged && n % 3 === 0 ? 'BucketheadZombie' : n % 2 ? 'ConeheadZombie' : 'Zombie', n % 5, 1000 + i * 25);
        }
        boss.summonTimer = boss.enraged ? 6 : 9; this.emit('boss-summon');
      }
      if (boss.mark) {
        boss.mark.remaining -= elapsed;
        if (boss.mark.remaining <= 0) {
          const { row, col, x, y } = boss.mark;
          const target = this.plants.find(p => p.row === row && p.col === col);
          if (target) this.hurtPlant(target, 1800);
          this.emit('boss-smash', { x, y }); boss.mark = null;
        }
      } else {
        boss.smashTimer -= elapsed;
        if (boss.smashTimer <= 0) {
          const candidates = this.plants.filter(p => p.hp > 0);
          const target = candidates[Math.floor(this.random() * candidates.length)];
          if (target) { boss.mark = { row: target.row, col: target.col, x: target.x, y: target.y, remaining: 2 }; this.emit('boss-warning'); }
          boss.smashTimer = boss.enraged ? 7 : 12;
        }
      }
    }
    hurtPlant(p, damage) {
      p.hp -= p.fusion?.fortified ? damage / 2 : damage;
      if (p.fusion?.armor) this.action(p, 'guard');
    }
    action(p, move) {
      this.emit('plant-action', { plantId: p.id, move });
    }
    fire(p, type = p.type, index = 0) {
      const def = byType.get(type);
      const f = p.fusion;
      const lift = f && !f.self && f.types[0] === type && byType.get(f.types[1]).interval ? 18 : 0;
      const shot = { id: this.id(), row: p.row, damage: (f?.damage || def.damage || 20) + (f?.power ? 10 : 0),
        freeze: f?.freeze || 5, ice: type === 'SnowPea' || !!f?.frost, water: type === 'DivineWaterShooter',
        splash: f?.splashDamage || def.splash || (f?.splash ? 26 : 0) };
      if (def.boomerang || (shot.water && f?.tidal)) {
        const endX = 1074;
        this.projectiles.push({ ...shot, plantId: p.id, arcSign: f?.reverseArc && index ? -1 : 1, boomerang: true, returning: false,
          x: p.x, y: p.y - 12 - lift, startX: p.x, startY: p.y - 12 - lift, endX,
          age: 0, legDuration: Math.max(0.65, (endX - p.x) / 560),
          piercing: true, hitIds: [] });
        this.action(p, shot.water ? 'water' : 'throw');
        return;
      }
      if (def.lobbed) {
        const target = this.zombies.filter(z => z.hp > 0 && this.canHitRow(z, p.row) && z.x > p.x - 20 && z.x < 1080).sort((a, b) => a.x - b.x)[0];
        if (!target) return;
        const startX = p.x + 8; const startY = p.y - 48;
        this.projectiles.push({ ...shot, melon: true, targetId: target.id, x: startX, y: startY,
          startX, startY, endX: target.x, endY: p.y - 15, age: 0,
          duration: Math.max(0.6, Math.min(1.3, Math.abs(target.x - startX) / 500)),
          arcHeight: Math.min(130, 55 + Math.abs(target.x - startX) * 0.12, Math.max(18, startY - 85)) });
        this.action(p, 'lob');
        return;
      }
      let y = p.y - 19 - lift;
      if (shot.water) {
        this.action(p, 'water');
        if (f?.lanes) {
          for (const row of [p.row - 1, p.row + 1]) {
            if (row < 0 || row >= GRID.rows) continue;
            this.projectiles.push({ ...shot, id: this.id(), row, x: p.x + 26, y, endY: this.center(row, 0).y - 19, piercing: true, hitIds: [] });
          }
        }
      } else if (f) {
        const paired = type === 'Repeater' || (f.self && type === 'SnowPea');
        const branch = paired ? (index % 2 ? 'lower' : 'upper') :
          f.types.includes('Repeater') ? 'middle' : 'lower';
        this.action(p, branch);
        if (!f.upgrade) y = p.y + ({ upper: -22, middle: -5, lower: 7 })[branch];
      }
      this.projectiles.push({ ...shot, x: p.x + 26, y, piercing: !!(def.piercing || f?.pierce), hitIds: [] });
    }
    splashDamage(b, x, directId) {
      for (const z of this.zombies) {
        if (z.hp <= 0 || z.id === directId || Math.abs(z.row - b.row) > 1 || Math.abs(z.x - x) > GRID.cellWidth * 1.25) continue;
        z.hp -= b.splash;
        if (b.ice) z.slow = Math.max(z.slow, b.freeze);
      }
    }
    moveProjectile(b, next) {
      // Sweep the whole segment so fast shots cannot skip a target between frames.
      const left = Math.min(b.x, next), right = Math.max(b.x, next);
      const targets = this.zombies.filter(z => z.hp > 0 && this.canHitRow(z, b.row) &&
        z.x + 22 >= left && z.x - 22 <= right && !b.hitIds.includes(z.id));
      if (!b.piercing) targets.sort((a, c) => a.x - c.x);
      for (const target of targets) {
        target.hp -= b.damage;
        if (b.ice) target.slow = Math.max(target.slow, b.freeze);
        if (b.splash) this.splashDamage(b, target.x, target.id);
        b.hitIds.push(target.id);
        this.emit('hit', { x: target.x, y: b.y, ice: b.ice, water: b.water, boomerang: b.boomerang });
        if (!b.piercing) { b.dead = true; break; }
      }
      b.x = next;
    }
    updateBoomerang(b, dt) {
      // Ease into the turn, with a higher outbound arc and a lower return arc.
      const endTime = b.returning ? 2 * b.legDuration : b.legDuration;
      b.age = Math.min(endTime, b.age + dt);
      const progress = b.age / b.legDuration;
      const distance = (b.endX - b.startX) * Math.sin(Math.PI * progress / 2);
      b.y = b.startY - b.arcSign * 16 * Math.sin(Math.PI * progress);
      this.moveProjectile(b, progress === 2 ? b.startX : b.startX + distance);
      if (b.age === endTime) {
        if (b.returning) {
          b.dead = true;
          if (!b.water) this.emit('plant-action', { plantId: b.plantId, move: 'catch' });
        }
        else { b.returning = true; b.hitIds.length = 0; }
      }
    }
    updateAbility(p, ability, dt) {
      const def = byType.get(ability.type);
      if (ability.type === 'SunFlower') {
        ability.timer -= dt;
        if (ability.timer <= 0) {
          this.addSun(p.x + 15, p.y + 15);
          const f = p.fusion;
          if (f) this.action(p, 'sun');
          if (f?.doubleSun) this.addSun(p.x - 24, p.y + 15);
          if (f?.armor) p.hp = Math.min(p.maxHp, p.hp + 150);
          ability.timer += f && !f.self && !f.armor && !f.bomb ? 12 : 15;
        }
        return;
      }
      if (!def.interval) return;
      if (ability.burst > 0) {
        ability.burst -= dt;
        if (ability.burst <= 0) {
          this.fire(p, ability.type, ++ability.shotIndex);
          if (--ability.remaining > 0) ability.burst = 0.16;
        }
      }
      ability.timer -= dt;
      if (ability.timer > 0) return;
      const inRange = z => this.canHitRow(z, p.row) ||
        (p.fusion?.lanes && (this.canHitRow(z, p.row - 1) || this.canHitRow(z, p.row + 1)));
      if (this.zombies.some(z => z.hp > 0 && inRange(z) && z.x > p.x - 20 && z.x < 1080)) {
        this.fire(p, ability.type);
        const count = p.fusion?.shots || (ability.type === 'Repeater' || p.fusion?.volley ? 2 : 1);
        if (count > 1) {
          ability.shotIndex = 0;
          ability.remaining = count - 1;
          ability.burst = 0.16;
        }
        ability.timer = def.interval;
      }
    }
    updateBomb(p, dt) {
      const radius = p.fusion?.radius || 1;
      const nearby = z => z.hp > 0 && Math.abs(z.row - p.row) <= radius && Math.abs(z.x - p.x) <= GRID.cellWidth * (radius + .65);
      if (p.fusion) {
        p.rearm = Math.max(0, p.rearm - dt);
        if (p.rearm > 0) return;
        if (p.fuseTime <= 0) {
          if (!this.zombies.some(nearby)) return;
          p.fuseTime = 1;
        }
        p.fuseTime = Math.max(0, p.fuseTime - dt);
        if (p.fuseTime > 0) return;
        p.rearm = 25;
        this.action(p, 'blast');
        if (p.fusion.sun) {
          this.addSun(p.x - 20, p.y + 15);
          this.addSun(p.x + 20, p.y + 15);
        }
      } else {
        if (p.age < 1) return;
        p.hp = 0;
      }
      for (const z of this.zombies) if (nearby(z)) z.hp -= p.fusion?.blastDamage || 1800;
      this.emit('explode', { x: p.x, y: p.y });
    }
    step(dt) {
      if (!['ready', 'playing'].includes(this.status) || !Number.isFinite(dt) || dt <= 0) return;
      dt = Math.min(dt, 0.1);
      for (const key of Object.keys(this.cooldowns)) this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
      for (const s of this.suns) { s.age += dt; s.y = Math.min(s.targetY, s.y + dt * 55); }
      if (this.autoCollectSun) {
        for (const s of [...this.suns]) if (s.age >= 1) this.collect(s.id);
      }
      this.suns = this.suns.filter(s => s.age < 16);
      if (this.status === 'ready') return;
      this.time += dt;
      if (this.time >= this.nextSky) { this.addSun(180 + this.random() * 680, 140 + this.random() * 350, true); this.nextSky = this.time + 7; }
      while (this.spawned < this.schedule.length && this.time >= this.schedule[this.spawned].at) {
        const s = this.schedule[this.spawned++]; this.spawn(s.type, s.row);
        if (s.wave !== this.wave) { this.wave = s.wave; if (!this.bossChallenge) this.emit('wave', { wave: s.wave }); }
      }
      for (const p of this.plants) {
        p.age += dt;
        if (p.type === 'CherryBomb' || p.fusion?.bomb) this.updateBomb(p, dt);
        if (p.hp <= 0) continue;
        if (!p.partner) this.updateAbility(p, p, dt);
        else {
          // Keep simultaneous shots in recipe order regardless of planting order.
          const first = p.fusion.types[0] === p.type ? p : p.partner;
          this.updateAbility(p, first, dt);
          this.updateAbility(p, first === p ? p.partner : p, dt);
        }
      }
      for (const b of this.projectiles) {
        if (b.melon) {
          b.age += dt;
          const target = this.zombies.find(z => z.id === b.targetId && z.hp > 0);
          if (target) b.endX = target.x;
          const progress = Math.min(1, b.age / b.duration);
          b.x = b.startX + (b.endX - b.startX) * progress;
          b.y = b.startY + (b.endY - b.startY) * progress - 4 * b.arcHeight * progress * (1 - progress);
          if (progress === 1) {
            if (target) {
              target.hp -= b.damage;
              if (b.ice) target.slow = Math.max(target.slow, b.freeze);
            }
            this.splashDamage(b, b.endX, b.targetId);
            b.dead = true; this.emit('melon-impact', { x: b.endX, y: b.endY });
          }
          continue;
        }
        if (b.endY !== undefined) b.y += Math.sign(b.endY - b.y) * Math.min(Math.abs(b.endY - b.y), 440 * dt);
        if (b.boomerang) this.updateBoomerang(b, dt);
        else this.moveProjectile(b, b.x + dt * (b.water ? 560 : 310));
      }
      this.projectiles = this.projectiles.filter(b => !b.dead && b.x < 1120);
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        z.slow = Math.max(0, z.slow - dt); const rate = z.slow > 0 ? 0.5 : 1;
        if (z.isBoss) { this.updateBoss(z, dt); continue; }
        const target = this.plants.filter(p => p.hp > 0 && p.row === z.row && z.x - p.x < 46 && z.x - p.x > -28).sort((a, b) => b.x - a.x)[0];
        z.attacking = !!target;
        if (target) {
          z.bite -= dt * rate;
          if (z.bite <= 0) {
            this.hurtPlant(target, 40);
            if (target.fusion?.armor && !target.fusion.sun) z.hp -= 40;
            z.bite = 0.5; this.emit('bite');
          }
        }
        else { z.x -= z.speed * rate * dt; z.bite = 0; }
        const mower = this.mowers[z.row];
        if (z.x < 122 && mower.status === 'ready') { mower.status = 'active'; this.emit('mower'); }
        if (z.x < 55 && mower.status === 'spent') { this.status = 'lost'; this.emit('lost'); return; }
      }
      for (const m of this.mowers) {
        if (m.status !== 'active') continue;
        const old = m.x; m.x += dt * 550;
        for (const z of this.zombies) if (!z.isBoss && z.row === m.row && z.x >= old - 65 && z.x <= m.x + 45) z.hp = 0;
        if (m.x > 1160) m.status = 'spent';
      }
      for (const z of this.zombies) if (z.hp <= 0) { this.kills++; if (z.isBoss) this.bossDefeated = true; this.emit('death', { x: z.x, y: z.y, row: z.row, boss: !!z.isBoss }); }
      this.zombies = this.zombies.filter(z => z.hp > 0);
      this.plants = this.plants.filter(p => p.hp > 0);
      if (this.spawned === this.schedule.length && this.zombies.length === 0) { this.status = 'won'; this.emit('won'); }
    }
  }
  const api = { Game, PLANTS, GRID, ZOMBIES, FUSIONS, fusionFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PVZ = api;
})(typeof window !== 'undefined' ? window : globalThis);
