// One continuous skin per recipe, including the flowering end of the seed pod.
// Previews, the recipe book and the lawn all use the same cached SVG.
(() => {
  'use strict';
  const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const line = (d, color, width = 3, opacity = 1) => path(d, 'none', `stroke="${color}" stroke-width="${width}" opacity="${opacity}"`);
  const oval = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const group = (transform, art) => `<g transform="${transform}">${art}</g>`;
  const joint = (part, art) => `<g class="${part}">${art}</g>`;
  const soft = (art, opacity) => `<g stroke="none" opacity="${opacity}">${art}</g>`;
  const shine = (x, y, n = 1) => group(`translate(${x} ${y}) scale(${n})`,
    path('M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10', '#fff', 'stroke="none"'));

  // Highlight, main colour, reflected hue, shadow and contour. The middle
  // colours are chosen for each pair rather than splitting a fruit in half.
  const tones = {
    SunFlower: {
      Peashooter: 'fff9ae dbe947 8fc432 508123 374520', WallNut: 'fff3a9 f2bd53 c68435 8d4824 54321a',
      SnowPea: 'fffed3 b8f8c5 61d4de 4685af 244858', Repeater: 'fff9a4 b9db42 57b247 317644 244328',
      CherryBomb: 'ffed92 ff9554 ef4851 ab2044 64253a', DivineWaterShooter: 'fffdd3 9ff5c9 41d2d7 1578ab 195169',
      MelonPult: 'fffda5 dce857 86c53b 348548 2d4924', Banana: 'fffca3 ffda39 ffa22c d46e1a 663518'
    },
    Peashooter: {
      WallNut: 'fff4b7 d7cf6b abac51 836330 473321', SnowPea: 'f4ffcf 9cf2ad 4accca 337f9f 20465b',
      Repeater: 'f6ffa5 b5e644 70ba33 347942 203f22', CherryBomb: 'fff6a4 ffac58 f85641 ac3032 642926',
      DivineWaterShooter: 'eeffce 81f2aa 29d7b6 1c839e 174750', MelonPult: 'f2ff96 c0ef56 76c141 298344 234322',
      Banana: 'fffba2 eee543 a8d034 6f9f26 514117'
    },
    WallNut: {
      SnowPea: 'faffef a9e4db 92b6b6 706c69 3e4042', Repeater: 'fff3a2 d3be56 93a041 59642e 40341d',
      CherryBomb: 'ffdea1 f09456 cb4935 852b2d 4d231d', DivineWaterShooter: 'e7fff8 87ddcf 52b3b8 536778 283f52',
      MelonPult: 'fff6aa c4d663 9ba343 7f652d 403c1a', Banana: 'fff5a2 f9ca4b cd8430 934623 582b16'
    },
    SnowPea: {
      Repeater: 'e3fffa 81edcf 46bcb8 256796 123f56', CherryBomb: 'fff1fa f8aadc c47bcb 6959ab 492960',
      DivineWaterShooter: 'f1ffff 96ebff 4ca8f3 324eae 243664', MelonPult: 'edffce 98f4cd 46c8bb 398291 1c4447',
      Banana: 'fffed4 f2ec82 9be1bc 4aaab8 304949'
    },
    Repeater: {
      CherryBomb: 'ffefa4 ff9752 d94333 902442 58232b', DivineWaterShooter: 'edffcb 6feab7 28beb7 186c8c 173c49',
      MelonPult: 'f2ff99 a2db43 56af46 226642 1c3922', Banana: 'ffffa0 e8dc36 93c32e 39853a 39401a'
    },
    CherryBomb: {
      DivineWaterShooter: 'ffe1fb fd8fae b662b9 4a57ab 422253', MelonPult: 'ffebb1 ff966c ed4c54 992446 552133',
      Banana: 'fff293 ffc149 fc7240 c12c36 682926'
    },
    DivineWaterShooter: { MelonPult: 'e7ffbe 79efc6 2eaeb3 19649c 1d4254', Banana: 'fffebe eae775 7be4b0 249ba0 22504d' },
    MelonPult: { Banana: 'fbffa3 e6ed48 a4d639 409449 344820' }
  };
  const gradients = (id, colors, focus = '.34 .25 .82') => {
    const [x,y,r] = focus.split(' ');
    const stops = colors.map((c,i) => `<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('');
    return `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${stops}</radialGradient>`;
  };
  // Two offshoots of the same stem: fruit on the left, flowering pods on
  // the right. Each pod tapers continuously from its stalk to a curled lip.
  const fruit = {
    nut: 'M79 103Q57 112 28 104Q15 98 16 81L14 65L20 39Q23 19 44 16L53 19L62 14Q80 13 86 36C110 60 107 92 79 103Z',
    berry: 'M79 103Q60 115 32 100C-5 77 11 13 48 30Q55 36 64 31Q81 19 88 37C112 59 107 92 79 103Z',
    drop: 'M79 103C26 123 -5 70 28 41Q50 25 49 9Q69 17 83 37C112 59 107 92 79 103Z',
    melon: 'M79 103C50 114 8 102 9 67Q9 23 49 23Q72 21 82 34C111 54 112 92 79 103Z',
    flake: 'M79 103Q50 116 27 91L11 89L15 73L6 53L18 48L14 25L34 29L46 10L59 23L75 17L83 36C109 58 110 92 79 103Z',
    pod: 'M79 103C49 116 15 99 13 68C9 37 28 15 57 18Q78 19 85 36C107 59 107 92 79 103Z',
    banana: 'M27 20L44 15C51 42 66 62 90 57Q104 54 112 45Q119 42 119 52C111 105 54 129 24 92C5 68 29 45 27 20Z'
  };

  function leaf(x,y,angle,w,h,fill) {
    return group(`translate(${x} ${y}) rotate(${angle}) scale(${w} ${h})`,
      path('M0 0C-8-22-31-28-50-10C-31-12-27 8 0 0Z',fill) +
      line('M-4-2Q-21-14-37-12','#f3ffad',2,.6));
  }
  function roots(ice, water, melon, nut) {
    const cold = ice || water;
    const green = cold ? 'url(#sage)' : 'url(#leaf)';
    let result = '';
    if (!nut) result += path('M44 112Q58 98 46 76L68 87L64 115Z',green);
    result += leaf(55,111,melon ? 21 : 10,1,.97,green) + leaf(60,112,-13,-1.06,.95,green);
    return result;
  }
  function frontLeaves(cold, shoots) {
    const green = cold ? 'url(#sage)' : 'url(#leaf)';
    return leaf(63,117,-14,.94,.77,green) + leaf(58,118,12,shoots ? -.89 : -.78,.71,green) +
      (cold ? shine(30,111,.53) : '');
  }
  const petals = Array.from({length:13}, (_,i) => group(`rotate(${i*360/13} 56 60)`,
    path('M44 35C22 8 56-16 65 17L63 36Z','url(#petal)','stroke="#904715" stroke-width="3"') +
    line('M47 11Q40 18 49 29','#fff5b2',2,.72))).join('');
  const fuse = line('M55 33Q56 11 83 13','#561f27',7) + line('M55 33Q56 11 83 13','#eda946',3) +
    path('M81 11L77 4L87 7L95 2L95 11L104 16L94 19L92 29L84 20L75 23Z','#ffbf29','stroke="#9c3414" stroke-width="3"') + shine(89,14,.85);
  const tendril = line('M49 26Q55 8 77 13Q93 19 84 25Q76 30 74 22','#214629',7) +
    line('M49 26Q55 8 77 13Q93 19 84 25Q76 30 74 22','#98ce38',3) +
    path('M56 21Q35 24 27 7Q52 2 56 21Z','url(#leaf)');
  const dew = path('M35 25Q41 20 28 7L45 14L53 3L61 15L78 9Q68 19 69 27Q52 21 35 25Z','url(#petal)','stroke="#996018" stroke-width="2.6"') +
    oval(53,17,4,5,'#8efff8','stroke="#90611a" stroke-width="2"');
  const crystals = path('M32 44L8 31L15 58L3 69L18 79L11 94L44 89Z','url(#frost)','stroke="#306387" stroke-width="3"') +
    line('M14 42L28 69L9 69M18 87L28 69','#eeffff',2.4);
  const ridges = path('M24 10Q-5 67 29 105L42 111Q19 91 28 75L21 63Q18 48 43 11ZM43 16Q31 40 41 47Q42 32 62 14ZM68 15Q83 32 78 47Q79 37 60 17ZM96 30Q110 84 82 93L91 75Q101 55 80 28ZM34 95Q49 103 44 80L59 106L74 89L69 109L38 111Z','#145735');
  const bark = line('M35 18L26 43L33 48L23 70L31 90M72 19L80 30L76 43M88 85L75 106M39 90L46 102','#72401f',3.5,.7) +
    line('M36 27L32 41M29 71L35 85M76 27L82 31','#fff5ba',2.5,.7);
  const ribbon = path('M23 39Q16 27 3 33L9 41L4 50Q12 52 23 39Z','url(#red)','stroke-width="3"') +
    path('M24 32Q39 27 50 31L55 40Q37 36 21 46Z','url(#red)','stroke-width="3"') +
    line('M27 35Q36 32 45 33','#ffad79',2);
  function flowerBranch(x, y, scale, angle, frost, branch = 'lower') {
    // The opening is a tapered fold inside the flower, without an outer ring.
    const bell = path('M-48 32C-37 21-40 11-34 2C-25-13-14-4-4-16C9-30 21 6 6 15C-2 20-12 11-22 17Q-31 21-41 36Z',
      'url(#bloom)', 'stroke-width="3.5"') +
      path('M-1-13C10-13 12 10 3 12C-5 12-7-3-1-13Z','#193233','stroke="none"') +
      line('M-28 2Q-23-3-14-3T-4-12','#fffdda',3.1,.85) +
      line('M-22 12Q-16 7-5 12','#294232',2.4,.35) +
      path('M-36 18Q-52 8-41-8Q-32-3-32 8Q-29 3-24 4Q-24 15-36 18Z',
        frost ? 'url(#sage)' : 'url(#leaf)','stroke-width="2.4"') +
      line('M-37 12L-40 0','#ecffb3',1.8,.8);
    return group(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`,joint('pod ' + branch,joint('bud',bell)));
  }
  function branches(twin, triple, ice) {
    const stem = ice ? 'url(#sage)' : 'url(#leaf)';
    let vine = path('M49 115Q56 96 29 82L52 78Q58 94 64 96L73 84L85 91Q74 96 66 116Z',stem);
    if (twin) {
      vine += path('M53 107C91 90 71 45 91 34L99 47C86 58 96 106 60 113Z',stem);
      vine += flowerBranch(109, triple ? 22 : 31,.79,-17,ice,'upper');
    }
    if (triple) vine += flowerBranch(113,56,.71,-5,ice,'middle');
    return vine;
  }
  function eyes(x,y,size,fierce) {
    return group(`translate(${x} ${y}) scale(${size})`,[0,24].map(dx =>
      oval(dx,0,7.8,11.6,'#fffae6','stroke-width="2.3"') +
      oval(dx+2,1,5.9,9.8,'#241922','stroke="none"') +
      oval(dx+3,-3,2.6,3,'white','stroke="none"')).join('') +
      (fierce ? line('M-9-15Q-4-15 7-9M17-9Q27-16 33-16','#392323',4.5) : ''));
  }
  const selfTones = {
    SunFlower: 'ffec99 fcb43b e57820 b4551f 6d3415',
    WallNut: 'fff4b0 e7ae56 c38336 87441e 4c2d16',
    SnowPea: 'f6ffff a4f3ff 49c1ec 3557ad 19355e',
    Repeater: 'ebffa1 8ade49 45ad4d 165548 1e432d',
    CherryBomb: 'ffe4a1 ff7653 df1235 930f37 4b1720',
    DivineWaterShooter: 'f0ffff 67f4fc 26adf0 275bba 1c3766',
    MelonPult: 'e5f78a 84cf40 44a647 135739 153d22',
    Banana: 'fffddb ffe547 ffbc19 e47713 693813'
  };
  function draw(types) {
    const self = types[0] === types[1];
    const has = id => types.includes(id);
    const sun = has('SunFlower'), nut = has('WallNut'), ice = has('SnowPea');
    const pea = has('Peashooter'), twin = has('Repeater'), cherry = has('CherryBomb');
    const water = has('DivineWaterShooter'), melon = has('MelonPult'), curved = has('Banana');
    const shoots = pea || twin || ice;
    const shape = nut ? 'nut' : cherry ? 'berry' : water ? 'drop' : melon ? 'melon' : ice ? 'flake' : 'pod';
    const outline = curved ? fruit.banana : fruit[shape];
    const [light, base, hue, dark, ink] = (self ? selfTones[types[0]] : tones[types[0]][types[1]]).split(' ');
    const defs = gradients('skin',[light,base,hue,dark],curved ? '.33 .29 .78' : '.36 .22 .85') +
      gradients('bloom',[light,base,ice && pea ? 'a4dd57' : hue,ice || water ? '429d97' : '73aa38'],'.64 .19 .81') +
      gradients('petal',['fff8ac','ffca31','ed7925']) +
      gradients('metal',['faf3bd','96b2ae','465c63']) +
      gradients('red',['ff9268','ed3136','97122c']) +
      gradients('frost',['ffffff','9fefff','529edb']) +
      gradients('sage',['c4fc9b','53beb0','23676b']) +
      gradients('leaf',['e1f887','84c738','347430']);
    let back = '', skin = '', crest = '', face = '';
    if (sun) back += petals;
    if (ice && (curved || shape !== 'flake')) back += curved ? group('translate(3 7) scale(.84)',crystals) : crystals;
    if (melon) {
      skin += soft(curved ? group('translate(15 5) scale(.9 1)',ridges) : ridges, cherry ? .48 : .54);
      crest += curved ? group('translate(-6 2) scale(.80)',tendril) :
        cherry ? group('translate(4 9) scale(.72)',tendril) :
        water ? group('translate(25 4) scale(.82)',tendril) : tendril;
    }
    if (nut) skin += curved ? group('translate(1 6) scale(.88 .94)',bark) : bark;
    if (curved) {
      skin += line('M24 65Q22 92 55 100Q80 106 104 82','#89490a',3,.35);
      skin += line('M25 65Q26 89 52 96','#fff5b0',2.4,.72);
      crest += path('M27 22L24 13L41 9L45 17Z','#916328','stroke-width="3"') + ribbon;
      crest += path('M109 49L115 44L120 47L119 56Z','#774523','stroke-width="2.5"');
    }
    if (water) {
      crest += curved ? group('translate(-2 -1) scale(.72)',dew) :
        cherry ? group('translate(-4 8) scale(.74)',dew) : nut ? group('translate(10 0) scale(.85)',dew) : dew;
      skin += line('M32 80Q39 99 69 96','#b8ffff',3,.7);
      face += shine(33,80,.74) + shine(80,90,.48);
    }
    if (cherry) crest += curved ? group('translate(-4 -2) scale(.87)',fuse) : fuse;
    if (ice) {
      skin += soft(path('M5 71L24 40L40 23L29 50L18 87L36 76L24 99L9 95Z','#bafaff'),.68);
      face += line('M13 65H30M17 58L26 72M17 72L26 58','#f3ffff',2.6);
    }
    if (sun) skin += soft(oval(35,79,7,4,'#ff865a') + oval(83,78,7,4,'#ff865a'),.7);
    // Upgrades grow a second tier of petals, stronger shells or extra fruiting shoots.
    if (self && sun) {
      back += group('translate(12 8) rotate(14 44 48) scale(.79)',petals);
      skin += soft(oval(60,41,4,5,'#a46120') + oval(51,38,2,3,'#a46120') + oval(69,38,2,3,'#a46120'),.55);
    }
    if (self && nut) {
      skin += path('M10 34L34 17L57 10L88 19L98 41Q78 34 61 44L51 44Q33 34 10 45Z','url(#metal)','stroke-width="3"') +
        path('M10 57L32 69L45 103H72L86 71L109 48L110 115H8Z','url(#metal)','stroke-width="3"') +
        oval(55,32,6,6,'url(#petal)','stroke-width="2"') + line('M26 30L39 25','#fffbe1',3);
    }
    if (self && cherry) crest += group('translate(108 0) scale(-.93 1)',fuse);
    if (self && ice) crest += group('translate(22 12) scale(.59)',crystals) + shine(65,39,.7);
    if (self && water) {
      back += path('M38 88Q-2 83 6 43L26 56L21 27L47 47M80 92Q124 101 123 47L101 58L108 29L77 48','url(#frost)','stroke-width="3"');
      crest += oval(111,22,6,8,'url(#frost)','stroke-width="2"') + oval(19,15,5,6,'url(#frost)','stroke-width="2"');
    }
    if (self && melon) {
      back += line('M31 90Q-3 38 30 20','#214524',10) + line('M31 90Q-3 38 30 20','#7ebe37',5);
      crest += group('translate(9 5) rotate(-18 24 20)',path('M1 11Q24 31 42 7Q49 34 23 34Q-1 33 1 11Z','url(#leaf)') +
        oval(22,13,15,12,'url(#skin)') + line('M18 3Q11 13 19 22M26 3Q35 15 26 24','#217035',3));
    }
    if (self && curved) {
      back += path('M30 46Q56 76 92 19L102 21Q102 71 45 77Z','url(#skin)') +
        line('M54 59Q80 50 91 32','#fff6b1',4) +
        path('M92 20L93 14L102 16L103 22Z','#794221');
      skin += shine(85,74,.65);
    }
    const eyeX = curved ? 35 : 49;
    const eyeY = curved ? 73 : 61;
    skin += soft(oval(eyeX-6,eyeY+13,2.7,2,'#'+dark) + oval(eyeX-12,eyeY+8,2,1.7,'#'+dark),.57);
    skin += line(curved ? 'M30 50L28 55' : cherry ? 'M26 49Q31 39 38 39' : 'M31 44Q35 35 43 33','#fffde4',4,.85);
    skin += soft(path('M5 72Q47 123 126 69V120H5Z','#'+ink),.1);
    face += joint('eyelids', eyes(eyeX,eyeY,curved ? .78 : .95,twin || cherry || curved));
    face += group(`translate(${eyeX+11} ${eyeY+16})`,path('M-10-1Q0 3 12-3Q6 13-6 7Z','#492328','stroke-width="2.5"') +
      line('M-4 5L4 4','#ff8378',3));
    const body = path(outline,'url(#skin)') + `<g clip-path="url(#shell)">${skin}</g>` + path(outline,'none');
    const head = joint('halo',back) + body + joint('crest',crest) + face;
    const art = joint('fruit',joint('thrower',joint('sling',joint('jet',joint('bloom',head)))));
    const fruitPosition = sun ? 'translate(2 6) scale(.73)' :
      curved ? 'translate(1 4) scale(.75)' : 'translate(0 2) scale(.84)';
    const four = self && twin;
    const double = twin || (self && ice);
    const hybrid = four
      ? branches(true, false, false) + group('translate(-3 6) scale(.77)',art) +
        flowerBranch(88,14,.60,-26,false,'upper') + flowerBranch(110,60,.71,-4,false) + flowerBranch(100,88,.79,8,false)
      : shoots
      ? branches(double, twin && pea, ice || water) + group(fruitPosition,art) +
        flowerBranch(109,twin && pea ? 88 : double ? 78 : curved ? 83 : 76,double ? .85 : 1,-7,ice || water)
      : sun ? group('translate(12 11) scale(.84)',art) : art;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs>${defs}<clipPath id="shell"><path d="${outline}"/></clipPath></defs><g stroke="#${ink}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">${roots(ice,water,melon,nut)}${joint('trunk',hybrid)}${joint('fronds',frontLeaves(ice || water,shoots))}</g></svg>`;
    return svg;
  }
  const templates = new Map(window.PVZ.FUSIONS.filter(f => !f.upgrade).map(f => [f, draw(f.types)]));
  let instance = 0;
  window.PVZ.fusionArt = recipe => {
    // Inline SVG exposes the joints to CSS. Each instance needs local paint and clip IDs.
    const prefix = 'sprout-' + (++instance) + '-';
    const art = recipe.upgrade ? '<img src="assets/Repeater.gif" alt="双发射手" draggable="false">' :
      templates.get(recipe).replaceAll('id="', 'id="' + prefix).replaceAll('url(#', 'url(#' + prefix);
    return `<span class="fusion-art" role="img" aria-label="${recipe.name}">${art}</span>`;
  };
})();
