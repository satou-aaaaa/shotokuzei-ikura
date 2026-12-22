// 所得税いくら？の問題を作る（ブラウザと node の両方で使う）。
// 中身は、国税庁タックスアンサー No.2260「所得税の税率」の速算表・計算例・1,000円未満の切り捨てに書いてあることだけ（［令和8年4月1日現在法令等］。2026-11-17 に読んだ。要点は共有フォルダ games/shotokuzei-ikura-research.md）。
// 1問は、課税される所得金額を読んで、所得税の額を選ぶ。正解したら2段目「税率は何％？」を選ぶ。
// 答えはコードで速算表（TAB）から計算する（金額×税率−控除額）。金額は種で決まる（同じ tag なら、どの端末でも同じ問題になる）。
// 所得控除の計算・復興特別所得税・防衛特別所得税・分離課税・3億3,000万円を超える人の調整は扱わない（画面に書く）。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS の並びは最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const AS_OF = "令和8年4月1日現在法令等";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    s: ["国税庁 タックスアンサー No.2260 所得税の税率", "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2260.htm"],
  };
  const MEDIA = { s: "課税される所得金額" };

  // 所得税の速算表（No.2260）。[この金額まで, 税率（％）, 控除額]。金額は1,000円未満を切り捨てた後の課税される所得金額。
  const MAN = 10000;
  const TAB = [
    [1949000, 5, 0],
    [3299000, 10, 97500],
    [6949000, 20, 427500],
    [8999000, 23, 636000],
    [17999000, 33, 1536000],
    [39999000, 40, 2796000],
    [Infinity, 45, 4796000],
  ];
  const cut = (yen) => Math.floor(yen / 1000) * 1000;
  const rowOf = (yen) => TAB.findIndex((x) => cut(yen) <= x[0]);
  // 所得税の額。1,000円未満を切り捨ててから、金額×税率−控除額。1,000円未満は0円（速算表は1,000円から）。
  const taxOf = (yen) => { const a = cut(yen); if (a < 1000) return 0; const [, r, d] = TAB[rowOf(a)]; return (a * r) / 100 - d; };

  // 2段目「税率は何％？」
  const GROUPS = {
    r5: { name: "5％", sub: "控除額0円", range: "1,000円から194万9,000円まで", set: "all" },
    r10: { name: "10％", sub: "控除額97,500円", range: "195万円から329万9,000円まで", set: "all" },
    r20: { name: "20％", sub: "控除額427,500円", range: "330万円から694万9,000円まで", set: "all" },
    r23: { name: "23％", sub: "控除額636,000円", range: "695万円から899万9,000円まで", set: "all" },
    r33: { name: "33％", sub: "控除額1,536,000円", range: "900万円から1,799万9,000円まで", set: "all" },
    r40: { name: "40％", sub: "控除額2,796,000円", range: "1,800万円から3,999万9,000円まで", set: "all" },
    r45: { name: "45％", sub: "控除額4,796,000円", range: "4,000万円以上", set: "all" },
  };
  const GRP_WHY = {
    r5: "課税される所得金額が1,000円から1,949,000円までは、税率5％・控除額0円です。所得税は「金額×0.05」です。",
    r10: "課税される所得金額が1,950,000円から3,299,000円までは、税率10％・控除額97,500円です。所得税は「金額×0.1−97,500円」です。",
    r20: "課税される所得金額が3,300,000円から6,949,000円までは、税率20％・控除額427,500円です。所得税は「金額×0.2−427,500円」です。",
    r23: "課税される所得金額が6,950,000円から8,999,000円までは、税率23％・控除額636,000円です。所得税は「金額×0.23−636,000円」です。",
    r33: "課税される所得金額が9,000,000円から17,999,000円までは、税率33％・控除額1,536,000円です。所得税は「金額×0.33−1,536,000円」です。",
    r40: "課税される所得金額が18,000,000円から39,999,000円までは、税率40％・控除額2,796,000円です。所得税は「金額×0.4−2,796,000円」です。",
    r45: "課税される所得金額が40,000,000円以上は、税率45％・控除額4,796,000円です。所得税は「金額×0.45−4,796,000円」です。",
  };
  const GRP_KEYS = Object.keys(GROUPS);
  const grpOf = (yen) => GRP_KEYS[rowOf(yen)];

  // 種類：[id, 難しさ, 場面（＄ が金額）, 金額の下限, 上限, 刻み, 端数を足すか, ヒント1]
  // 金額は [下限, 上限] の中から「刻み」の倍数で選ぶ（境目そのものを出す種類は 下限=上限）。端数を足す種類は、1〜999円を足す。
  // 2段目（税率）は金額から速算表で決まる（種類の金額の範囲は1つの段に収まる。QA が見る）。
  const D = [
    ["p5_baito", 0, "アルバイトのAさん。課税される所得金額は＄。", 100000, 1900000, 10000, 0, "194万9,000円までは、どの税率？"],
    ["p5_nenkin", 0, "年金ぐらしのBさん。課税される所得金額は＄。", 500000, 1500000, 10000, 0, "5％の段は、控除額がいくら？"],
    ["p10_kaisha", 0, "会社員のCさん。課税される所得金額は＄。", 2000000, 3200000, 100000, 0, "195万円から329万9,000円までは、どの段？"],
    ["p10_part", 0, "パートのDさん。課税される所得金額は＄。", 2000000, 3200000, 10000, 0, "金額×税率から、控除額を引く。"],
    ["p20_kaisha", 0, "会社員のEさん。課税される所得金額は＄。", 3400000, 6900000, 100000, 0, "330万円から694万9,000円までは、どの段？"],
    ["p20_kojin", 0, "パン屋を営むFさん。課税される所得金額は＄。", 4000000, 6000000, 10000, 0, "金額×税率から、控除額を引く。"],
    ["p23_rei", 0, "国税庁の計算例。課税される所得金額は＄。", 7000000, 7000000, 1, 0, "695万円から899万9,000円までは、どの段？"],
    ["p5_gakusei", 0, "学生のGさん。課税される所得金額は＄。", 100000, 900000, 10000, 0, "5％の段は、金額×0.05。"],
    ["p10_haken", 0, "派遣社員のHさん。課税される所得金額は＄。", 2100000, 3000000, 10000, 0, "10％の段の控除額は？"],
    ["p20_kango", 0, "看護師のIさん。課税される所得金額は＄。", 3500000, 6500000, 10000, 0, "20％の段の控除額は？"],
    ["p23_kaisha", 1, "会社員のJさん。課税される所得金額は＄。", 7000000, 8900000, 100000, 0, "695万円から899万9,000円までは、どの段？"],
    ["p23_ishi", 1, "歯科医院を営むKさん。課税される所得金額は＄。", 7100000, 8800000, 10000, 0, "23％の段の控除額は？"],
    ["p33_kanri", 1, "管理職のLさん。課税される所得金額は＄。", 9100000, 17900000, 100000, 0, "900万円から1,799万9,000円までは、どの段？"],
    ["p33_bengo", 1, "弁護士のMさん。課税される所得金額は＄。", 10000000, 17000000, 10000, 0, "33％の段の控除額は？"],
    ["p5_sen", 1, "フリーランスのNさん。課税される所得金額は＄。", 1000, 1949000, 1000, 0, "1,000円単位の金額でも、計算のしかたは同じ。"],
    ["p10_sen", 1, "会社員のOさん。課税される所得金額は＄。", 1951000, 3298000, 1000, 0, "1,000円単位の金額でも、計算のしかたは同じ。"],
    ["p20_sen", 1, "会社員のPさん。課税される所得金額は＄。", 3301000, 6948000, 1000, 0, "1,000円単位の金額でも、計算のしかたは同じ。"],
    ["k195", 1, "会社員のQさん。課税される所得金額はちょうど＄。", 1950000, 1950000, 1, 0, "10％の段は「1,950,000円から」。"],
    ["k1949", 1, "会社員のRさん。課税される所得金額は＄。", 1949000, 1949000, 1, 0, "5％の段は「1,949,000円まで」。"],
    ["k330", 1, "会社員のSさん。課税される所得金額はちょうど＄。", 3300000, 3300000, 1, 0, "20％の段は「3,300,000円から」。"],
    ["k695", 1, "会社員のTさん。課税される所得金額はちょうど＄。", 6950000, 6950000, 1, 0, "23％の段は「6,950,000円から」。"],
    ["k900", 1, "会社員のUさん。課税される所得金額はちょうど＄。", 9000000, 9000000, 1, 0, "33％の段は「9,000,000円から」。"],
    ["p40_yakuin", 2, "会社役員のVさん。課税される所得金額は＄。", 18100000, 39900000, 100000, 0, "1,800万円から3,999万9,000円までは、どの段？"],
    ["p45_yakuin", 2, "会社役員のWさん。課税される所得金額は＄。", 41000000, 100000000, 1000000, 0, "4,000万円以上は、どの段？"],
    ["k1800", 2, "会社役員のXさん。課税される所得金額はちょうど＄。", 18000000, 18000000, 1, 0, "40％の段は「18,000,000円から」。"],
    ["k4000", 2, "会社役員のYさん。課税される所得金額はちょうど＄。", 40000000, 40000000, 1, 0, "45％の段は「40,000,000円以上」。"],
    ["k3999", 2, "会社役員のZさん。課税される所得金額は＄。", 39999000, 39999000, 1, 0, "40％の段は「39,999,000円まで」。"],
    ["k6949", 2, "会社員のあさひさん。課税される所得金額は＄。", 6949000, 6949000, 1, 0, "20％の段は「6,949,000円まで」。"],
    ["k8999", 2, "会社員のいぶきさん。課税される所得金額は＄。", 8999000, 8999000, 1, 0, "23％の段は「8,999,000円まで」。"],
    ["k17999", 2, "会社員のうみさん。課税される所得金額は＄。", 17999000, 17999000, 1, 0, "33％の段は「17,999,000円まで」。"],
    ["h5", 2, "課税される所得金額を出したら＄（1,000円未満の端数あり）。", 100000, 1900000, 1000, 1, "まず1,000円未満の端数を切り捨てる。"],
    ["h10", 2, "課税される所得金額を出したら＄（1,000円未満の端数あり）。", 1950000, 3298000, 1000, 1, "まず1,000円未満の端数を切り捨てる。"],
    ["h20", 2, "課税される所得金額を出したら＄（1,000円未満の端数あり）。", 3300000, 6948000, 1000, 1, "まず1,000円未満の端数を切り捨てる。"],
    ["h23", 2, "課税される所得金額を出したら＄（1,000円未満の端数あり）。", 6950000, 8998000, 1000, 1, "まず1,000円未満の端数を切り捨てる。"],
    ["h33", 2, "課税される所得金額を出したら＄（1,000円未満の端数あり）。", 9000000, 17998000, 1000, 1, "まず1,000円未満の端数を切り捨てる。"],
  ];

  const yen = (n) => n.toLocaleString("ja-JP") + "円";
  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end

  // 2026-12-24 の日からは、まちがいの選び肢を「正解より小さい数・大きい数」の個数を決めて作り、正解が大きさの順でばらける（それまでは、正解がいつも大きさの真ん中だった：4択の93%。2026-12-22 磨く回）。
  // 過去の日の問題は変えない。日付つきの tag（種類|日付:…）が NEW_OPTS より前なら、前のやり方で作る
  const NEW_OPTS = "2026-12-24", newOpts = (tag) => { const m = /\|(\d{4}-\d{2}-\d{2}):/.exec(String(tag)); return !m || m[1] >= NEW_OPTS; };
  function maker(id, sent, lo, hi, step, frac) {
    return (R, lv, nu) => {
      const n = Math.floor((hi - lo) / step), base = lo + ri(R, 0, n) * step, amt = frac ? base + ri(R, 1, 999) : base;
      const ans = taxOf(amt), a = cut(amt), i = rowOf(amt), [, r, d] = TAB[i];
      const sentence = sent.replace("＄", yen(amt));
      // 選び肢：控除額を引き忘れた額・となりの段の税率と控除額で出した額・控除額を足した額・（端数あり）切り捨て忘れの額から3つ
      const cand = new Set([(a * r) / 100, (a * r) / 100 + d]);
      for (const j of [i - 1, i + 1]) if (TAB[j]) cand.add((a * TAB[j][1]) / 100 - TAB[j][2]);
      if (frac) cand.add(Math.floor((amt * r) / 100 - d));
      const ok = (x) => Number.isInteger(x) && x > 0 && x !== ans;
      const wrong0 = [...cand].filter(ok);
      // 足りないときは、答えの1割ずつ上と下の額（1万円未満は10円単位、ほかは100円単位）を足す（どの問題も選び肢は4つ）
      const u = ans < 10000 ? 10 : 100;
      for (const k of [1, -1, 2, -2, 3, 4, 5, 6]) { if (new Set(wrong0).size >= 3) break; const x = Math.round((ans * (1 + k / 10)) / u) * u || u * (k + 8); if (ok(x) && !wrong0.includes(x)) wrong0.push(x); }
      let wrong;
      if (nu) {
        // 正解より小さいまちがい rk 個・大きいまちがい 3-rk 個（rk は 0〜3 から等しい確率）。足りない側は、答えの1割ずつ下・上の額で足す
        const un = ans < 1000 ? 1 : ans < 10000 ? 10 : 100, lowP = new Set(wrong0.filter((x) => x < ans)), highP = new Set(wrong0.filter((x) => x > ans));
        for (let k = 1; k <= 9; k++) { const dn = Math.round((ans * (1 - k / 10)) / un) * un, up = Math.round((ans * (1 + k / 10)) / un) * un; if (ok(dn) && dn < ans) lowP.add(dn); if (ok(up) && up > ans) highP.add(up); }
        const rk = ri(R, 0, 3), low = pickN(R, [...lowP].sort((x, y) => x - y), rk), high = pickN(R, [...highP].sort((x, y) => x - y), 3 - rk);
        wrong = [...low, ...high];
      } else wrong = pickN(R, [...new Set(wrong0)].sort((x, y) => x - y), 3);
      const opts = shuffle(R, [ans, ...wrong]).map(yen);
      return { type: "act", q: `${sentence}　所得税はいくら？`, opts, ans: yen(ans), rev: false, full: `${sentence} → ${yen(a)}×${r}％−${yen(d)}＝${yen(ans)}`, amt, tax: ans, grp: grpOf(amt), v: `${amt}` };
    };
  }
  const KINDS = D.map(([id, lv, sent, lo, hi, step, frac, look]) => { const grp = grpOf(lo); return { id, lv, grp, col: "s", sent, lo, hi, step, frac, look, src: ["s"], name: GROUPS[grp].name + "：" + sent.replace(/＄/, "○円").slice(0, 24) + "…", key: `税率${GROUPS[grp].name}（${GROUPS[grp].range}・${GROUPS[grp].sub}）`, why: GRP_WHY[grp], make: maker(id, sent, lo, hi, step, frac) }; });
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  const GRP_OF = Object.fromEntries(KINDS.map((k) => [k.id, k.grp]));
  const groupsOf = (g) => Object.keys(GROUPS).filter((x) => GROUPS[x].set === GROUPS[g].set);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv, newOpts(tag));
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], media: MEDIA[k.col], src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const SZE = { KINDS, BY, GROUPS, GRP_OF, GRP_WHY, LV, SRC, MEDIA, TAB, AS_OF, taxOf, cut, rowOf, grpOf, kindsOf, groupsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = SZE; else root.SZE = SZE;
})(typeof self !== "undefined" ? self : this);
