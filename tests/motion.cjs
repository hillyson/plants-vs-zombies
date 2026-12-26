const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.GAME_URL || 'http://localhost:5173/';
const cell = (row, col) => `[data-row="${row}"][data-col="${col}"]`;

// Measure the visible pixels of the ring and cross, including scaled mobile layouts.
async function checkMarker(page, width) {
  const tile = page.locator(cell(0, 0));
  const png = await tile.screenshot({ path: `test-results/marker-${width}.png` });
  const result = await page.evaluate(async src => {
    const img = new Image(); img.src = src; await img.decode();
    const canvas = document.createElement('canvas');
    const w = canvas.width = img.width, h = canvas.height = img.height;
    const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, w, h).data;
    const ring = [], cross = [];
    for (let y = 0; y < h * .28; y++) for (let x = Math.floor(w * .66); x < w; x++) {
      const i = 4 * (y*w+x), r = data[i], g = data[i+1], b = data[i+2];
      if (r > 190 && g > 180 && b > 151 && r-b < 83) ring.push([x,y]);
      if (r > 170 && g > 157 && b < 149 && r-b > 85) cross.push([x,y]);
    }
    const center = pixels => [0,1].map(axis => {
      const coords = pixels.map(p => p[axis]);
      return (Math.min(...coords) + Math.max(...coords))/2;
    });
    const [cx,cy] = center(ring);
    // Exclude similarly colored petals outside the circular button.
    const inside = cross.filter(([x,y])=>Math.hypot(x-cx,y-cy)<w*.112);
    return { ring: [cx,cy], cross: center(inside), pixels: [ring.length,inside.length], dpr: devicePixelRatio };
  }, 'data:image/png;base64,' + png.toString('base64'));
  console.log('Marker', width, result);
  assert.ok(result.pixels.every(n => n > 4));
  for (const axis of [0,1]) assert.ok(Math.abs(result.ring[axis]-result.cross[axis]) <= 1, 'centers within one device pixel');
}

async function checkPause(page) {
  await page.click(cell(0,0)); await page.click('#confirm-fusion');
  await page.keyboard.press('9');
  await page.click(cell(0,1)); await page.click(cell(0,1)); await page.click('#confirm-fusion');
  await page.keyboard.press('1'); await page.click(cell(1,0));
  await page.click('#start');
  for (const [at, ms] of [[1,6100],[11,7500]]) {
    await page.waitForFunction(t => __pvz.game.time >= t && (t !== 11 || __pvz.game.sun >= 275), at);
    await page.click('#pause');
    assert.equal(await page.locator('#pause').textContent(),'▷');
    assert.ok(await page.locator('#resume-game').isVisible());
    const snapshot = () => page.evaluate(() => {
      const g=__pvz.game;
      return [g.time, g.status, g.sun, g.suns.length, g.spawned, g.plants.map(p=>p.timer),
        getComputedStyle(document.querySelector('.fused .fruit')).transform];
    });
    await page.waitForTimeout(100);
    const stopped = await snapshot();
    assert.equal(stopped[1], 'paused');
    assert.equal(stopped[2], at === 1 ? 150 : 275);
    await page.waitForTimeout(ms);
    assert.deepEqual(await snapshot(), stopped);
    await page.click('#resume-game');
    await page.waitForFunction(t => __pvz.game.time > t, stopped[0]);
    assert.equal(await page.locator('#pause').textContent(),'Ⅱ');
    console.log('PASS real pause, frozen then resumed', at, stopped.slice(0,5));
  }
  await page.keyboard.press('2'); await page.click(cell(1,0));
  assert.equal(await page.locator('.fusion-preview h2').innerText(), '向阳豆炮');
  await page.click('#confirm-fusion');
  await page.waitForFunction(() => __pvz.game.spawned === 1 && __pvz.game.projectiles.some(b=>b.returning));
  assert.equal(await page.locator('.fused').count(),3);
  console.log('PASS paid cross-fusion after resume, sky sun, first wave and returning blades');
}

async function checkMotion(page) {
  await page.evaluate(() => {
    __pvz.reset(1,'free');
    const g = __pvz.game;
    const rows = [
      ['Banana'], ['Banana','SnowPea'], ['Repeater','MelonPult'], ['WallNut','SunFlower'],
      ['CherryBomb','CherryBomb'], ['DivineWaterShooter','DivineWaterShooter'],
      ['Banana','Banana'], ['SnowPea','SnowPea'], ['WallNut','WallNut'], ['SunFlower','SunFlower'],
      ['MelonPult','MelonPult'], ['Repeater','Repeater'], ['Peashooter','Peashooter'],
      ['MelonPult'], ['DivineWaterShooter']
    ];
    rows.forEach(([a,b], i)=>{
      const row = i%5, col = 2*Math.floor(i/5);
      g.plant(a,row,col); if (b) g.fuse(b,row,col);
    });
    __pvz.render();
    window.moves = rows.map(()=>({}));
    const plants = [...document.querySelectorAll('.plant-entity')];
    const layer = document.getElementById('entity-layer');
    layer.addEventListener('animationstart', e => {
      if (!e.animationName.startsWith('act-')) return;
      const i = plants.indexOf(e.target.closest('.plant-entity'));
      if (i < 0) return;
      const values = new Set();
      const frames = () => {
        const s = getComputedStyle(e.target);
        values.add([s.translate,s.rotate,s.transform,s.filter].join('|'));
        moves[i][e.animationName] = Math.max(moves[i][e.animationName] || 0,values.size);
        if (values.size < 5 && s.animationName.includes(e.animationName)) requestAnimationFrame(frames);
      };
      requestAnimationFrame(frames);
    });
  });
  await page.waitForTimeout(450);
  await page.mouse.move(1,1);
  await page.locator('#scene-viewport').screenshot({path:'test-results/idle-a.png'});
  const samples = await page.evaluate(async () => {
    // The closed preview remains in the document. Only sample planted sprites.
    const nodes = [...document.querySelectorAll('#entity-layer .plant-entity :is(.banana-body,.banana-leaves,.knot,.fruit,.pod,.fronds,.crest,.melon-plant > img,.divine-water-plant > img)')];
    const records = nodes.map(el => ({
      plant: el.closest('.plant-entity').querySelector('.fusion-art')?.ariaLabel || el.closest('.plant-entity').querySelector('img').alt,
      part: el.getAttribute('class') || 'img',
      width: el.getBoundingClientRect().width,
      frames: new Set()
    }));
    for (let n = 0; n < 12; n++) {
      await new Promise(resolve => setTimeout(resolve, 90));
      nodes.forEach((el,i) => records[i].frames.add(getComputedStyle(el).transform));
    }
    return records.map(record => ({ ...record, frames: record.frames.size }));
  });
  assert.ok(samples.length >= 33);
  for (const s of samples) {
    // Some recipes intentionally have no crown decoration.
    if (s.part === 'crest' && !s.width) continue;
    assert.ok(s.width > 0 && s.frames >= 3, JSON.stringify(s));
  }
  console.log('PASS lawn idle', samples.filter(s=>s.width).length, 'moving parts in 12 samples');

  await page.locator('#scene-viewport').screenshot({path:'test-results/idle-b.png'});
  await page.click('#start');
  await page.evaluate(() => {
    const g=__pvz.game;
    for(let row=0;row<5;row++) g.spawn('BucketheadZombie',row,860);
    g.spawn('BucketheadZombie',3,g.center(3,2).x+36);
    g.spawn('BucketheadZombie',3,g.center(3,0).x+36);
    g.spawn('BucketheadZombie',4,298);
  });
  await page.waitForTimeout(480);
  await page.locator('#scene-viewport').screenshot({path:'test-results/attack.png'});
  await page.waitForFunction(()=>__pvz.game.time > 5.7);
  const observed = await page.evaluate(()=>moves);
  console.log('Motion samples', observed);
  const expected = ['throw catch','throw lower','upper lower lob','guard sun','blast','water','throw catch',
    'upper lower','guard','sun','lob','upper lower','upper','lob','water'];
  expected.forEach((names,i)=>names.split(' ').forEach(name=>{
    assert.ok(observed[i]['act-'+name] >= 2,`plant ${i} has moving ${name} frames`);
  }));
  console.log('PASS idle poses and visible attack, catch, production, shell defense and explosion frames');
}

(async()=>{
  fs.mkdirSync('test-results',{recursive:true});
  const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || 'chrome'});
  const errors=[];
  try {
    for (const [width,height] of [[390,844],[844,390],[1280,1050]]) {
      const mobile = width<1024;
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:mobile? 2:1,isMobile:mobile,hasTouch:mobile});
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
      await page.goto(base+'?test=1');
      await page.click('#mode-free'); await page.click(cell(0,0));
      await page.mouse.move(1,1);
      await page.waitForTimeout(350);
      await checkMarker(page,width);
      if (!mobile) { await checkPause(page); await checkMotion(page); }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
