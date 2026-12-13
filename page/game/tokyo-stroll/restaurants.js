// Original vector artwork for the restaurant names in the local POI survey.
// Chain lettering, colours and canopies share the regular streamed shop atlas.
Tokyo.restaurants = (() => {
  // Pattern, lettering, fascia, lettering colour, symbol, menu, canopy.
  const brands = [
    [/^Pepper Lunch/i, 'Pepper Lunch', '#11573d', '#fffbea', 'pepper', 'grill', 0xc12f23],
    [/^焼肉ライク$/, 'YAKINIKU LIKE', '#231f1f', '#fffbee', '焼肉', 'grill', 0xb5221a],
    [/^松屋$/, '松屋', '#ffcf16', '#18386e', 'matsuya', 'rice', 0x234583],
    [/^吉野家/, '吉野家', '#ff8b14', '#171313', 'yoshinoya', 'rice', 0x25221d],
    [/^すき家/, 'すき家', '#be1724', '#fffdf5', 'SUKIYA', 'rice', 0xb01924],
    [/マクドナルド/, 'McDonald’s', '#342a27', '#ffffff', 'arches', 'burger', 0xbf1d24],
    [/モスバーガー/, 'MOS BURGER', '#166345', '#ffffff', 'MOS', 'burger', 0xf3e8d2],
    [/バーガーキング/, 'BURGER KING', '#542519', '#ffeed9', 'BK', 'burger', 0xc34021],
    [/ケンタッキー/, 'KFC', '#fffdf4', '#1c1917', 'KFC', 'grill', 0xb81e32],
    [/^サイゼリヤ/, 'Saizeriya', '#fff7d8', '#13734b', 'italia', 'pizza', 0xb1281f],
    [/^日高屋/, '日高屋', '#f1be16', '#2a2019', '熱烈中華食堂', 'ramen', 0xa02216],
    [/^てんや$/, '天丼てんや', '#173c79', '#fff6df', '天', 'rice', 0x183472],
    [/CoCo壱番屋|^壱番屋$/, 'CoCo壱番屋', '#f7bf28', '#56301d', 'CURRY HOUSE', 'curry', 0x693d23],
    [/^やよい軒/, 'やよい軒', '#211e1b', '#fffbe8', 'YAYOI', 'rice', 0x332f2a],
    [/^ガスト/, 'ガスト', '#db3123', '#fff8db', 'Café', 'grill', 0xbf201d],
    [/^ほっともっと/, 'Hotto Motto', '#fffefa', '#b11f30', 'HM', 'rice', 0xb1252b],
    [/^丸亀製麺/, '丸亀製麺', '#fff8e3', '#29201d', '讃岐', 'soba', 0x352820],
    [/^すしざんまい/, 'すしざんまい', '#fffbea', '#b1241c', '鮨', 'sushi', 0x1d3453],
    [/^安安$/, '七輪焼肉　安安', '#bd251a', '#ffedce', '炭火', 'grill', 0x282324],
    [/^サバイチャイ/, 'サバイチャイ', '#f5d332', '#b72622', 'THAI', 'rice', 0x226247],
  ];
  // For independents use the recorded name and a cuisine-specific family of
  // signs. Keep an unknown cuisine unlabelled instead of inventing a specialty.
  const styles = [
    [/ら[ーあぁ]めん|ラーメン|麺|家系|まる玉|壱角家|中華そば/, 'ramen', '麺', '#a72b1b', '#fff5d8'],
    [/寿司|鮨|すし|寿し|まぐろ|海鮮|磯丸水産/, 'sushi', '鮨', '#f8e7c5', '#182f46'],
    [/そば|蕎麦|うどん|饂飩/, 'soba', '和', '#23354c', '#ffefd5'],
    [
      /焼肉|牛角|ステーキ|焼き?鳥|ホルモン|焼き?とん|炭火|和牛|串焼|焼き?肉/,
      'grill',
      '炭',
      '#2e211d',
      '#ffdb96',
    ],
    [/ちゃんこ|相撲|力士|鍋|しゃぶ/, 'hotpot', '鍋', '#4a3326', '#ffefcd'],
    [/餃子|ぎょうざ|中華|飯店|小籠包|台湾|香港|酒楼/, 'rice', '福', '#a92216', '#ffebae'],
    [/カレー|インド|ヒマラヤ|ネパール|curry|BLISS/i, 'curry', '', '#f0ae32', '#6b241b'],
    [/バーガー|burger|shake tree|サブウェイ/i, 'burger', '', '#254432', '#fff6df'],
    [/ピザ|ピッツ|イタリア|pizza|ドミノ|パスタ|pasta|osteria/i, 'pizza', '', '#27573c', '#ffefcf'],
  ];
  function style(shop, fallback) {
    const chain = brands.find(([pattern]) => pattern.test(shop.name));
    if (chain) {
      const [, name, bg, ink, mark, meal, canopy] = chain;
      const kiosk = ['matsuya', 'pepper', 'SUKIYA'].includes(mark);
      return { name, bg, ink, mark, meal, canopy, chain: true, kiosk };
    }
    const mealStyle = styles.find(([pattern]) => pattern.test(shop.name));
    const [, meal, mark, bg, ink] = mealStyle || [null, 'rice', '', fallback, '#fff4d8'];
    const traditional =
      !!mark ||
      (!mealStyle &&
        /[一-龯ぁ-ん]/.test(shop.name) &&
        !/インド|タイ|韓国|ケバブ|フレンチ|ビストロ/.test(shop.name));
    return { name: shop.name, meal, mark, bg, ink, traditional, canopy: parseInt(bg.slice(1), 16) };
  }
  function sign(c, x, y, { name, bg, ink, mark, chain, traditional }) {
    c.save();
    c.translate(x, y);
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const disk = (x, y, r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.fill();
    };
    const text = (str, font, x, y, width, color) => {
      c.fillStyle = color;
      c.font = font;
      c.fillText(str, x, y, width);
    };
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    rect(0, 0, 256, 52, bg);
    if (mark === 'arches') {
      c.lineWidth = 4.5;
      c.strokeStyle = '#ffca11';
      c.beginPath();
      c.moveTo(13, 42);
      c.bezierCurveTo(13, -3, 32, -2, 32, 39);
      c.bezierCurveTo(32, -2, 51, -3, 51, 42);
      c.stroke();
    } else if (mark === 'matsuya') {
      disk(52, 25, 19, '#154894');
      disk(52, 20, 15, '#faf1da');
      disk(52, 20, 11, '#d73725');
      text('MATSUYA', 'bold 10px sans-serif', 210, 27, 62, ink);
      text(name, '900 35px sans-serif', 127, 26, 92, ink);
    } else if (mark === 'yoshinoya') {
      rect(0, 3, 256, 4, '#211d16');
      rect(0, 45, 256, 4, '#211d16');
      rect(31, 10, 42, 32, '#241910');
      text('牛丼', 'bold 18px serif', 52, 27, 38, 'white');
      text('YOSHINOYA', 'bold 9px sans-serif', 211, 27, 63, ink);
      text(name, '900 32px serif', 127, 25, 96, ink);
    } else if (mark === 'pepper') {
      disk(30, 26, 19, '#ffcf32');
      disk(30, 26, 15, '#26221b');
      text('P', 'italic 900 25px serif', 29, 27, 27, '#ffce28');
      text(name, 'italic 900 29px sans-serif', 150, 22, 191, ink);
      text('ペッパーランチ', 'bold 10px sans-serif', 147, 39, 135, ink);
    } else if (mark === 'italia') {
      rect(0, 3, 256, 3, '#237041');
      rect(0, 46, 256, 3, '#c5321d');
      text(name, 'italic bold 36px serif', 103, 27, 177, ink);
      text('サイゼリヤ', 'bold 14px sans-serif', 209, 27, 72, '#c52118');
    } else if (mark === 'KFC') {
      for (const i of [0, 1, 2, 9, 10, 11]) rect(i * 22, 0, 14, 52, '#bb1b27');
      text('KFC', 'italic 900 41px serif', 128, 28, 113, ink);
    } else if (mark) {
      const red = bg.startsWith('#a') || bg.startsWith('#b') ? '#fff0cc' : '#be2519';
      disk(32, 26, 19, red);
      text(mark, 'bold 23px serif', 32, 27, 31, red === '#be2519' ? '#fff9ed' : bg);
    }
    if (!['matsuya', 'yoshinoya', 'pepper', 'italia', 'KFC'].includes(mark)) {
      if (traditional) {
        rect(6, 4, 244, 1, ink);
        rect(6, 46, 244, 1, ink);
      }
      const face = traditional ? 'bold 32px serif' : chain ? '900 30px sans-serif' : 'bold 29px sans-serif';
      text(name, face, mark ? 149 : 128, 28, mark ? 185 : 228, ink);
    }
    c.restore();
  }
  return { style, sign };
})();

// The last two columns in the existing poster texture are unused. Draw the
// specials there once, then reuse the same UVs for windows and menu stands.
Tokyo.menuCards = (ctx) => {
  const slots = {};
  const recipes = [
    ['burger', 'BURGER', '#ab2820'],
    ['rice', 'お弁当', '#b83e15'],
    ['grill', 'GRILL', '#184133'],
    ['sushi', 'にぎり', '#1d3850'],
    ['ramen', 'ラーメン', '#b12414'],
    ['soba', 'そば', '#30304b'],
    ['pizza', 'PIZZA', '#0d6d43'],
    ['curry', 'カレー', '#a1541e'],
    ['hotpot', '鍋料理', '#612a21'],
  ];
  recipes.forEach(([meal, label, bg], i) => {
    const x = 1536 + (i % 3) * 170,
      y = 1024 + Math.floor(i / 3) * 256;
    slots[meal] = [x, y, 170, 256];
    ctx.save();
    ctx.translate(x, y);
    const rect = (x, y, w, h, ink) => {
      ctx.fillStyle = ink;
      ctx.fillRect(x, y, w, h);
    };
    const oval = (x, y, a, b, ink, rotation = 0) => {
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, rotation, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
    };
    function dish(x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const pan = meal === 'grill' || meal === 'hotpot';
      oval(0, 5, 68, 49, '#784225');
      oval(0, 0, 69, 49, pan ? '#101215' : '#ffffff');
      oval(0, 0, 62, 43, pan ? '#332422' : '#f7dfb0');
      if (meal === 'burger') {
        oval(0, 22, 53, 16, '#d68321');
        oval(0, 11, 55, 15, '#4c2318');
        rect(-49, -1, 98, 10, '#fabd14');
        oval(0, -4, 53, 12, '#ca3514');
        for (let j = -4; j <= 4; j++) oval(j * 12, -10, 11, 8, '#78a92d');
        oval(0, -21, 52, 22, '#e89221');
        for (let j = 0; j < 15; j++)
          oval(Math.sin(j * 2.1) * 37, -22 + Math.cos(j * 4) * 10, 2, 1, '#ffe9be');
      } else if (meal === 'sushi') {
        for (let j = 0; j < 6; j++) {
          const a = ((j % 3) - 1) * 35,
            b = j < 3 ? -14 : 15;
          oval(a, b, 15, 13, 'white');
          oval(a, b - 4, 16, 10, ['#ee693d', '#d7342d', '#edac1c'][j % 3], -0.26);
          oval(a - 4, b - 6, 1, 9, '#ffd5a3', -0.4);
        }
      } else if (meal === 'pizza') {
        oval(0, 0, 60, 42, '#d14e14');
        oval(0, 0, 55, 38, '#ffc64a');
        for (let j = 0; j < 9; j++) oval(40 * Math.sin(7 * j), 27 * Math.cos(7 * j), 9, 7, '#ac341c');
        oval(0, 0, 8, 7, '#207031');
      } else {
        const noodles = meal === 'ramen' || meal === 'soba';
        oval(0, 0, 59, 40, noodles ? '#984923' : meal === 'curry' ? '#834222' : '#fff6dc');
        if (noodles) {
          for (let j = 0; j < 13; j++) {
            ctx.beginPath();
            ctx.ellipse(0, 0, 40 - j * 1.8, 24 - j, Math.sin(j) * 0.5, 0, Math.PI * 2);
            ctx.strokeStyle = meal === 'soba' ? '#c9aa76' : '#ffc962';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        } else {
          for (let j = 0; j < 45; j++)
            oval(27 + 18 * Math.sin(7 * j), 22 * Math.cos(j * 4), 4, 3, pan ? '#ffc120' : '#fff5e1');
        }
        for (let j = 0; j < 6; j++)
          oval(-37 + j * 10, -6 + 9 * Math.sin(j), 8, 16, j % 2 ? '#9f4622' : '#c87541', 0.31);
        oval(26, -12, 16, 13, '#fffeec');
        oval(26, -12, 10, 9, '#ffad14');
        for (let j = 0; j < 21; j++)
          oval(26 * Math.sin(2 * j), 15 + 8 * Math.cos(j * 7), 3, 2, j % 2 ? '#5f9021' : '#22763d');
      }
      ctx.restore();
    }
    rect(0, 0, 170, 256, bg);
    ctx.fillStyle = '#fff9d9';
    ctx.font = '900 28px sans-serif';
    ctx.fillText(label, 85, 26, 148);
    rect(6, 48, 158, 172, '#ffdeb1');
    dish(85, 107, 1.05);
    dish(47, 187, 0.52);
    dish(123, 187, 0.52);
    ctx.fillStyle = '#fff5d7';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('TAKE OUT', 85, 238);
    ctx.restore();
  });
  return slots;
};
