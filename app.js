/* ============================================================================
   KAIRO-STYLE 2.5D ISOMETRIC TYCOON ANTHOLOGY ENGINE (app.js v3 HD)
   - Native 576x360 pixel world -> 2x crisp integer 1152x720 canvas
   - Full Galleon Ship Hull & Ocean Wake for High Sea Saga, Dollhouse Cutaway for Land Sims
   - Domain-authentic terminology, Live Chronicle Log, Pre-build Synergy Foreshadowing
   ============================================================================ */
(function () {
  'use strict';

  const GAMES = window.KAIRO_GAMES;
  const SPR = window.KairoSprites;

  const STORAGE_KEY = 'kairo_iso_anthology_6in1_v3_hd';
  const BUILD_SIZE = 6;
  const WORLD_SIZE = 7;
  const NATIVE_W = 576;
  const NATIVE_H = 360;
  const HALF_W = 32;
  const HALF_H = 16;
  const ORIGIN_X = 288;
  const ORIGIN_Y = 92;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  class ChiptuneAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }
    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) this.ctx = new Ctx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    blip(freq, dur = 0.065, type = 'triangle', vol = 0.055, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + dur + 0.015);
    }
    coin() {
      this.blip(1046.5, 0.045, 'square', 0.03, 0);
      this.blip(1567.98, 0.08, 'square', 0.034, 0.042);
    }
    place() {
      this.blip(392, 0.055, 'triangle', 0.06, 0);
      this.blip(587.33, 0.08, 'triangle', 0.06, 0.05);
    }
    combo() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.blip(f, 0.11, 'triangle', 0.065, i * 0.075));
    }
    fanfare() {
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => this.blip(f, 0.14, 'triangle', 0.07, i * 0.088));
    }
    warn() {
      this.blip(235, 0.09, 'sawtooth', 0.038, 0);
    }
  }
  const sfx = new ChiptuneAudio();

  const SEASONS = [
    { name: '春', icon: '🌸', petal: '#ffa6c1' },
    { name: '夏', icon: '🌻', petal: '#94f279' },
    { name: '秋', icon: '🍁', petal: '#f28b44' },
    { name: '冬', icon: '❄️', petal: '#ffffff' }
  ];

  function gridToIso(gx, gy) {
    return {
      x: ORIGIN_X + (gx - gy) * HALF_W,
      y: ORIGIN_Y + (gx + gy) * HALF_H
    };
  }

  function isoToGrid(px, py) {
    const u = (px - ORIGIN_X) / HALF_W;
    const v = (py - ORIGIN_Y) / HALF_H;
    return {
      gx: Math.round((u + v) / 2),
      gy: Math.round((v - u) / 2)
    };
  }

  function makeGameSave(key) {
    const g = GAMES[key];
    const tiles = Array(BUILD_SIZE * BUILD_SIZE).fill(null);
    g.starters.forEach(([gx, gy, fid]) => {
      tiles[gy * BUILD_SIZE + gx] = { facId: fid, lv: 1, visits: 0 };
    });
    return {
      cash: 18500,
      res: 32,
      year: 1,
      season: 0,
      week: 1,
      weekAcc: 0,
      fever: 24,
      feverTimer: 0,
      burstTimer: 0,
      tiles,
      combosFound: [],
      staff: g.staff.map((s) => ({ id: s.id, hired: s.hired, lv: 1 })),
      synthJob: null,
      works: [],
      trophies: [],
      logs: [g.quotes[0], g.quotes[1], g.quotes[2]],
      played: false
    };
  }

  function makeMasterSave() {
    const saves = {};
    Object.keys(GAMES).forEach((k) => { saves[k] = makeGameSave(k); });
    return {
      version: 4,
      active: 'onsen',
      speed: 1,
      zoom: 1,
      sound: true,
      saves
    };
  }

  let master = makeMasterSave();

  const rt = {
    view: 'hub',
    brushId: 'f1',
    selIdx: null,
    hoverGx: -1,
    hoverGy: -1,
    guests: [],
    workers: [],
    floaters: [],
    boss: { active: true, hp: 650, maxHp: 650, respawn: 0 },
    spawnAcc: 0,
    quoteAcc: 0,
    hubCanvases: {},
    resetConfirm: false
  };

  function loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (!p || !p.saves) return;
      master.active = GAMES[p.active] ? p.active : 'onsen';
      master.speed = typeof p.speed === 'number' ? p.speed : 1;
      master.zoom = p.zoom === 1.25 ? 1.25 : 1;
      master.sound = p.sound !== false;
      Object.keys(GAMES).forEach((k) => {
        if (p.saves[k] && Array.isArray(p.saves[k].tiles) && p.saves[k].tiles.length === 36) {
          master.saves[k] = Object.assign(makeGameSave(k), p.saves[k]);
        }
      });
    } catch (_e) {
      master = makeMasterSave();
    }
  }

  function saveAll() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(master));
    } catch (_e) {
      // Ignore quota issue
    }
  }

  function cfg() { return GAMES[master.active]; }
  function sv() { return master.saves[master.active]; }

  function pushLog(msg) {
    const s = sv();
    if (!Array.isArray(s.logs)) s.logs = [];
    if (s.logs[0] !== msg) {
      s.logs.unshift(msg);
      if (s.logs.length > 5) s.logs.pop();
    }
    const box = document.getElementById('chronicle-list');
    if (box) {
      box.textContent = '';
      s.logs.slice(0, 3).forEach((line) => {
        const d = document.createElement('div');
        d.className = 'chronicle-item';
        d.textContent = line;
        box.appendChild(d);
      });
    }
  }

  function toast(text) {
    const el = document.getElementById('toast-pop');
    el.textContent = text;
    el.classList.add('is-visible');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('is-visible'), 3200);
  }

  function evaluateCombos(gameKey, notify = false) {
    const g = GAMES[gameKey];
    const s = master.saves[gameKey];
    const mults = Array(36).fill(1.0);
    const namesAt = Array.from({ length: 36 }, () => []);
    const pairs = [];

    for (let y = 0; y < BUILD_SIZE; y++) {
      for (let x = 0; x < BUILD_SIZE; x++) {
        const i1 = y * BUILD_SIZE + x;
        const t1 = s.tiles[i1];
        if (!t1) continue;

        [[1, 0], [0, 1]].forEach(([dx, dy]) => {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= BUILD_SIZE || ny >= BUILD_SIZE) return;
          const i2 = ny * BUILD_SIZE + nx;
          const t2 = s.tiles[i2];
          if (!t2) return;

          g.combos.forEach((cb) => {
            if ((t1.facId === cb.a && t2.facId === cb.b) || (t1.facId === cb.b && t2.facId === cb.a)) {
              mults[i1] += cb.bonus;
              mults[i2] += cb.bonus;
              if (!namesAt[i1].includes(cb.name)) namesAt[i1].push(cb.name);
              if (!namesAt[i2].includes(cb.name)) namesAt[i2].push(cb.name);
              pairs.push({ x1: x, y1: y, x2: nx, y2: ny, name: cb.name });

              if (!s.combosFound.includes(cb.id)) {
                s.combosFound.push(cb.id);
                if (notify && rt.view === 'game' && master.active === gameKey) {
                  sfx.combo();
                  const msg = `✨ ${g.terms.synergy}达成：【${cb.name}】(${cb.desc})`;
                  toast(msg);
                  pushLog(msg);
                  const p1 = gridToIso(x, y);
                  const p2 = gridToIso(nx, ny);
                  addFloater((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 18, `连携UP! ${cb.name}`, '#fff3b0', '#7a3b00');
                }
              }
            }
          });
        });
      }
    }
    return { mults, namesAt, pairs };
  }

  function previewHoverSynergies(gx, gy, brushFacId) {
    if (gx < 0 || gx >= BUILD_SIZE || gy < 0 || gy >= BUILD_SIZE) return [];
    const s = sv();
    if (s.tiles[gy * BUILD_SIZE + gx]) return [];
    const g = cfg();
    const hits = [];
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => {
      const nx = gx + dx;
      const ny = gy + dy;
      if (nx < 0 || nx >= BUILD_SIZE || ny < 0 || ny >= BUILD_SIZE) return;
      const nt = s.tiles[ny * BUILD_SIZE + nx];
      if (!nt) return;
      g.combos.forEach((cb) => {
        if ((brushFacId === cb.a && nt.facId === cb.b) || (brushFacId === cb.b && nt.facId === cb.a)) {
          hits.push({ nx, ny, name: cb.name, bonus: cb.bonus });
        }
      });
    });
    return hits;
  }

  function calcPopularity(gameKey) {
    const g = GAMES[gameKey];
    const s = master.saves[gameKey];
    const { mults } = evaluateCombos(gameKey, false);
    let pop = 75;
    s.tiles.forEach((t, idx) => {
      if (!t) return;
      const f = g.facilities.find((item) => item.id === t.facId);
      if (f) pop += f.appeal * (1 + (t.lv - 1) * 0.35) * mults[idx];
    });
    s.works.forEach((w) => { pop += Math.round(w.score * 0.65); });
    pop += s.trophies.length * 50;
    return Math.round(pop);
  }

  function calcRoyalty(gameKey) {
    return master.saves[gameKey].works.reduce((sum, w) => sum + w.royalty, 0);
  }

  function calcStaffSkill(gameKey) {
    const g = GAMES[gameKey];
    const s = master.saves[gameKey];
    let sk = 0;
    s.staff.forEach((st) => {
      if (!st.hired) return;
      const m = g.staff.find((x) => x.id === st.id);
      if (m) sk += m.skill * (1 + (st.lv - 1) * 0.3);
    });
    return Math.round(sk * (s.burstTimer > 0 ? 1.65 : 1.0));
  }

  function addFloater(nx, ny, text, bg = '#fff7cc', fg = '#3b210d') {
    if (rt.floaters.length > 26) rt.floaters.shift();
    rt.floaters.push({ x: nx, y: ny, text, bg, fg, life: 1.4 });
  }

  function placeFacility(gx, gy, facId) {
    const idx = gy * BUILD_SIZE + gx;
    const g = cfg();
    const s = sv();
    const f = g.facilities.find((x) => x.id === facId);
    if (!f || s.tiles[idx]) return;
    if (s.cash < f.cost) {
      sfx.warn();
      toast(`资金不足：建造【${f.name}】需 ¥${f.cost.toLocaleString()}`);
      return;
    }
    s.cash -= f.cost;
    s.tiles[idx] = { facId: f.id, lv: 1, visits: 0 };
    rt.selIdx = idx;
    sfx.place();
    const pos = gridToIso(gx, gy);
    addFloater(pos.x, pos.y - 24, `落成! ${f.name}`, '#e5f7e0', '#195e17');
    pushLog(`🔨 新设施【${f.name}】建造完工，${g.terms.pop}与魅力同步提升！`);
    evaluateCombos(master.active, true);
    syncUI();
    saveAll();
  }

  function upgradeFacility(idx) {
    const g = cfg();
    const s = sv();
    const t = s.tiles[idx];
    if (!t || t.lv >= 5) return;
    const f = g.facilities.find((x) => x.id === t.facId);
    const cost = Math.round(f.cost * 0.85 * t.lv);
    if (s.cash < cost) {
      sfx.warn();
      toast(`升级资金不足（需 ¥${cost.toLocaleString()}）`);
      return;
    }
    s.cash -= cost;
    t.lv += 1;
    sfx.combo();
    const pos = gridToIso(idx % BUILD_SIZE, Math.floor(idx / BUILD_SIZE));
    addFloater(pos.x, pos.y - 24, `Lv.${t.lv} 强化!`, '#fff3b0', '#6e3800');
    pushLog(`⬆️ 【${f.name}】强化升至 Lv.${t.lv}，${g.terms.fee}大幅增长！`);
    syncUI();
    saveAll();
  }

  function removeFacility(idx) {
    const g = cfg();
    const s = sv();
    const t = s.tiles[idx];
    if (!t) return;
    const f = g.facilities.find((x) => x.id === t.facId);
    const refund = Math.round((f ? f.cost : 1000) * 0.5);
    s.cash += refund;
    s.tiles[idx] = null;
    rt.selIdx = null;
    sfx.place();
    toast(`已拆除改建，回收资金 ¥${refund.toLocaleString()}`);
    syncUI();
    saveAll();
  }

  function autoDemoCombo() {
    const g = cfg();
    const s = sv();
    const targetCb = g.combos.find((c) => !s.combosFound.includes(c.id)) || g.combos[0];
    const fa = g.facilities.find((x) => x.id === targetCb.a);
    const fb = g.facilities.find((x) => x.id === targetCb.b);
    if (!fa || !fb) return;

    for (let y = 0; y < BUILD_SIZE; y++) {
      for (let x = 0; x < BUILD_SIZE - 1; x++) {
        const i1 = y * BUILD_SIZE + x;
        const i2 = y * BUILD_SIZE + x + 1;
        if (!s.tiles[i1] && !s.tiles[i2]) {
          const need = fa.cost + fb.cost;
          if (s.cash < need) {
            sfx.warn();
            toast(`扩建契合组合需要 ¥${need.toLocaleString()}`);
            return;
          }
          s.cash -= need;
          s.tiles[i1] = { facId: fa.id, lv: 1, visits: 0 };
          s.tiles[i2] = { facId: fb.id, lv: 1, visits: 0 };
          sfx.place();
          evaluateCombos(master.active, true);
          syncUI();
          saveAll();
          return;
        }
      }
    }
    toast('沙盘暂无相邻双空位，可先点击旧设施拆除腾位');
  }

  function updateSynthPreview() {
    const cvs = document.getElementById('synth-preview-canvas');
    if (!cvs) return;
    const g = cfg();
    const i1 = Number(document.getElementById('slot-base').value) || 0;
    const i2 = Number(document.getElementById('slot-core').value) || 0;
    const i3 = Number(document.getElementById('slot-top').value) || 0;

    SPR.renderSynthesisIcon(cvs.getContext('2d'), g.id, i1, i2, i3);

    const seed = (i1 + i2 * 2 + i3) % 3;
    const valA = Math.min(100, 56 + i1 * 11 + (seed === 0 ? 18 : 6));
    const valB = Math.min(100, 52 + i2 * 10 + i3 * 6 + (seed <= 1 ? 14 : 4));
    document.getElementById('synth-stat-a-lbl').textContent = `${g.statAName} ${valA}`;
    document.getElementById('synth-stat-b-lbl').textContent = `${g.statBName} ${valB}`;
    document.getElementById('synth-bar-a').style.width = `${valA}%`;
    document.getElementById('synth-bar-b').style.width = `${valB}%`;

    const lbl = document.getElementById('synth-affinity-label');
    if (seed === 0) {
      lbl.textContent = '契合度预测：★ 殿堂神作级黄金三层组合！';
      lbl.style.color = '#b55b00';
    } else if (seed === 1) {
      lbl.textContent = '契合度预测：◎ 相性拔群（评审高分加成）';
      lbl.style.color = '#1e781b';
    } else {
      lbl.textContent = '契合度预测：○ 品质稳健（可借职人爆气冲分）';
      lbl.style.color = 'var(--ink-muted)';
    }
  }

  function startSynthesis() {
    const g = cfg();
    const s = sv();
    if (s.synthJob) return;
    const resNeed = 14 + s.works.length * 3;
    const cashNeed = 1100 + s.works.length * 300;
    if (s.res < resNeed || s.cash < cashNeed) {
      sfx.warn();
      toast(`${g.terms.res}或资金不足（需 💡${resNeed} 与 ¥${cashNeed.toLocaleString()}）`);
      return;
    }
    const i1 = Number(document.getElementById('slot-base').value) || 0;
    const i2 = Number(document.getElementById('slot-core').value) || 0;
    const i3 = Number(document.getElementById('slot-top').value) || 0;
    s.res -= resNeed;
    s.cash -= cashNeed;
    s.synthJob = {
      name: `${g.slot3[i3].slice(0, 4)}·${g.slot1[i1].slice(0, 4)}`,
      great: ((i1 + i2 * 2 + i3) % 3) <= 1,
      prog: 0,
      qual: Math.round(calcStaffSkill(master.active) * 0.5)
    };
    sfx.place();
    pushLog(`🧪 团队启动新作企划：《${s.synthJob.name}》！`);
    toast(`开始打磨新作：《${s.synthJob.name}》！`);
    syncUI();
  }

  function completeSynthesis() {
    const g = cfg();
    const s = sv();
    const job = s.synthJob;
    if (!job) return;
    s.synthJob = null;

    const pwr = job.qual * (job.great ? 1.32 : 1.05) + s.combosFound.length * 2.5;
    const base = Math.min(10, Math.max(5, Math.round(5.6 + pwr / 25)));
    const scores = [
      Math.min(10, base),
      Math.min(10, base + (job.great ? 1 : 0)),
      Math.min(10, Math.max(5, base + (Math.random() < 0.55 ? 1 : 0))),
      Math.min(10, base + (job.great ? 1 : 0))
    ];
    const total = scores.reduce((a, b) => a + b, 0);
    const royalty = Math.round(total * 27 * (job.great ? 1.25 : 1));
    const bonusCash = total * 110;

    s.cash += bonusCash;
    s.works.unshift({ name: job.name, score: total, great: job.great, royalty });
    if (s.works.length > 8) s.works.pop();
    pushLog(`🏆 《${job.name}》荣获评委 ${total}/40 分，${g.terms.royalty} +¥${royalty}/周！`);

    showReviewModal(
      `《${job.name}》品鉴审查会`,
      job.great ? '配方判定：【★ 绝妙黄金三层连携！】' : '配方判定：【○ 扎实传统工艺】',
      scores,
      `总评 ${total} / 40 分！首发奖励入账 +¥${bonusCash.toLocaleString()}，并永久带来每周 +¥${royalty} ${g.terms.royalty}！`
    );
    syncUI();
    saveAll();
  }

  function showReviewModal(title, sub, scores, summary) {
    sfx.fanfare();
    document.getElementById('rev-title').textContent = title;
    document.getElementById('rev-sub').textContent = sub;
    const box = document.getElementById('rev-judges');
    box.textContent = '';
    ['审查员A', '评论家B', '主编C', '开罗会长'].forEach((n, idx) => {
      const d = document.createElement('div');
      d.className = 'judge-box';
      const sp = document.createElement('span');
      sp.textContent = n;
      const st = document.createElement('strong');
      st.textContent = `${scores[idx]}`;
      d.appendChild(sp);
      d.appendChild(st);
      box.appendChild(d);
    });
    document.getElementById('rev-summary').textContent = summary;
    const dlg = document.getElementById('review-dialog');
    if (typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal();
  }

  function hireOrTrain(staffId) {
    const g = cfg();
    const s = sv();
    const st = s.staff.find((x) => x.id === staffId);
    const m = g.staff.find((x) => x.id === staffId);
    if (!st || !m) return;

    if (!st.hired) {
      if (s.cash < m.cost) {
        sfx.warn();
        toast(`聘任资金不足（需 ¥${m.cost.toLocaleString()}）`);
        return;
      }
      s.cash -= m.cost;
      st.hired = true;
      rebuildWorkerActors();
      sfx.combo();
      pushLog(`🌟 招牌成员【${m.name}】正式入驻团队！`);
      toast(`招牌成员【${m.name}】正式入驻沙盘！`);
    } else if (st.lv < 5) {
      const cost = st.lv * 6;
      if (s.res < cost) {
        sfx.warn();
        toast(`进修特训需要 💡${cost} 点${g.terms.res}`);
        return;
      }
      s.res -= cost;
      st.lv += 1;
      sfx.coin();
      toast(`${m.name} 特训升至 Lv.${st.lv}！`);
    }
    syncUI();
    saveAll();
  }

  function activateBurst() {
    const g = cfg();
    const s = sv();
    if (s.res < 12) {
      sfx.warn();
      toast(`启动全员爆气需要 💡12 点${g.terms.res}`);
      return;
    }
    s.res -= 12;
    s.burstTimer = 24;
    rt.workers.forEach((w) => { w.emote = 'fire'; w.emoteTimer = 3.5; });
    sfx.combo();
    pushLog('🔥 全员开启开罗爆气冲刺，效率与收益全面暴涨！');
    toast('🔥 全员开启开罗爆气光环！研发效率与收益大幅飙升！');
    syncUI();
  }

  function claimAward(awardId) {
    const g = cfg();
    const s = sv();
    const aw = g.awards.find((x) => x.id === awardId);
    if (!aw || s.trophies.includes(awardId)) return;
    const pop = calcPopularity(master.active);
    if (pop < aw.reqPop || s.combosFound.length < aw.reqCb) {
      sfx.warn();
      toast(`参评条件未满：需${g.terms.pop} ≥${aw.reqPop} 且点亮 ${aw.reqCb} 项${g.terms.synergy}（当前 ${pop} / ${s.combosFound.length}）`);
      return;
    }
    s.trophies.push(awardId);
    s.cash += aw.prize;
    s.res += 20;
    pushLog(`🏆 制霸全国大奖：【${aw.name}】，奖金 +¥${aw.prize.toLocaleString()}！`);
    showReviewModal(
      `🏆 荣获【${aw.name}】！`,
      `${g.title} · 全国年度总评鉴`,
      [10, 10, 10, 10],
      `四位评委全票满分通过！赢取大赛奖金 +¥${aw.prize.toLocaleString()}、${g.terms.res} +20 💡，${g.terms.pop}永久 +50！`
    );
    syncUI();
    renderHub();
    saveAll();
  }

  function rebuildWorkerActors() {
    const g = cfg();
    const s = sv();
    rt.workers = [];
    s.staff.forEach((st, idx) => {
      if (!st.hired) return;
      const m = g.staff.find((x) => x.id === st.id);
      rt.workers.push({
        shirt: m ? m.shirt : '#3a7ca5',
        hat: (m && m.hat) ? m.hat : g.workerHat,
        gx: 1 + (idx % 4),
        gy: 2 + (idx % 2),
        tx: 2,
        ty: 2,
        wait: 0.4,
        anim: idx,
        emote: null,
        emoteTimer: 0
      });
    });
  }

  function spawnGuest() {
    const g = cfg();
    const s = sv();
    const built = [];
    s.tiles.forEach((t, idx) => { if (t) built.push(idx); });
    if (!built.length) return;

    const targetIdx = built[Math.floor(Math.random() * built.length)];
    const destGx = targetIdx % BUILD_SIZE;
    const destGy = Math.floor(targetIdx / BUILD_SIZE);
    const shirts = ['#38a1eb', '#ef5b46', '#4ec244', '#f0a818', '#9b6be0'];
    const isKairobotVIP = Math.random() < 0.14;
    const fromLeft = Math.random() < 0.55;

    rt.guests.push({
      shirt: shirts[Math.floor(Math.random() * shirts.length)],
      hat: isKairobotVIP ? 'kairobot' : (Math.random() < 0.65 ? g.guestHat : 'hair'),
      gx: fromLeft ? 0.2 : 6.1,
      gy: fromLeft ? 6.1 : 0.3,
      phase: 'to_gate',
      tx: 3,
      ty: 6.0,
      destGx,
      destGy,
      targetIdx,
      stay: 1.35,
      anim: Math.random() * 10,
      emote: null,
      emoteTimer: 0
    });
  }

  function stepWorld(rawDt) {
    if (rt.view !== 'game' || master.speed === 0) return;
    const dt = rawDt * master.speed;
    const g = cfg();
    const s = sv();
    s.played = true;

    if (s.burstTimer > 0) s.burstTimer = Math.max(0, s.burstTimer - dt);
    if (s.feverTimer > 0) {
      s.feverTimer = Math.max(0, s.feverTimer - dt);
      if (s.feverTimer === 0) {
        s.fever = 0;
        document.getElementById('iso-viewport-frame').classList.remove('is-fever');
      }
    }

    rt.quoteAcc += dt;
    if (rt.quoteAcc >= 11) {
      rt.quoteAcc = 0;
      const q = g.quotes[Math.floor(Math.random() * g.quotes.length)];
      pushLog(q);
    }

    if (g.hasDeckBoss && !rt.boss.active) {
      rt.boss.respawn -= dt;
      if (rt.boss.respawn <= 0) {
        rt.boss.active = true;
        rt.boss.maxHp = 650 + s.year * 180;
        rt.boss.hp = rt.boss.maxHp;
      }
    }

    s.weekAcc += dt;
    if (s.weekAcc >= 6.5) {
      s.weekAcc -= 6.5;
      s.week += 1;
      const roy = calcRoyalty(master.active);
      if (roy > 0) {
        s.cash += roy;
        const gp = gridToIso(2.5, 0.5);
        addFloater(gp.x, gp.y - 20, `${g.terms.royalty} +¥${roy}`, '#e5f7e0', '#165e14');
      }
      s.res += Math.max(1, rt.workers.length);
      if (s.week > 4) {
        s.week = 1;
        s.season = (s.season + 1) % 4;
        if (s.season === 0) {
          s.year += 1;
          toast(`🌸 进入第 ${s.year} 年，可前往「大奖存档」挑战年度总评鉴！`);
        }
      }
      saveAll();
    }

    if (s.synthJob) {
      const sk = calcStaffSkill(master.active);
      s.synthJob.prog += dt * (8.2 + sk * 0.09);
      if (Math.random() < 0.1 * dt) {
        s.synthJob.qual += Math.max(1, Math.round(sk * 0.08));
        const pickW = rt.workers[Math.floor(Math.random() * Math.max(1, rt.workers.length))];
        if (pickW) {
          pickW.emote = 'bulb';
          pickW.emoteTimer = 1.6;
        }
      }
      if (s.synthJob.prog >= 100) completeSynthesis();
    }

    const pop = calcPopularity(master.active);
    const feverBoost = s.feverTimer > 0 ? 0.38 : 1.0;
    const interval = Math.max(0.32, (2.25 - pop / 285) * feverBoost);
    rt.spawnAcc += dt;
    if (rt.spawnAcc >= interval && rt.guests.length < 22) {
      rt.spawnAcc = 0;
      spawnGuest();
    }

    const builtCells = [];
    s.tiles.forEach((t, i) => {
      if (t) builtCells.push([i % BUILD_SIZE, Math.floor(i / BUILD_SIZE)]);
    });

    rt.workers.forEach((w) => {
      w.anim += dt * 6;
      if (w.emoteTimer > 0) {
        w.emoteTimer = Math.max(0, w.emoteTimer - dt);
        if (w.emoteTimer === 0) w.emote = null;
      }
      const dx = w.tx - w.gx;
      const dy = w.ty - w.gy;
      const d = Math.hypot(dx, dy);
      if (d < 0.12) {
        w.wait -= dt;
        if (w.wait <= 0) {
          w.wait = 1.4 + Math.random() * 1.5;
          if (builtCells.length) {
            const [bx, by] = builtCells[Math.floor(Math.random() * builtCells.length)];
            w.tx = bx + 0.18;
            w.ty = by + 0.22;
          }
          if (s.burstTimer > 0 || Math.random() < 0.34) {
            s.res += 1;
            w.emote = s.burstTimer > 0 ? 'fire' : 'bulb';
            w.emoteTimer = 1.4;
          }
        }
      } else {
        const spd = s.burstTimer > 0 ? 2.45 : 1.48;
        w.gx += (dx / d) * spd * dt;
        w.gy += (dy / d) * spd * dt;
      }
    });

    const { mults } = evaluateCombos(master.active, false);
    for (let i = rt.guests.length - 1; i >= 0; i--) {
      const v = rt.guests[i];
      v.anim += dt * 7;
      if (v.emoteTimer > 0) {
        v.emoteTimer = Math.max(0, v.emoteTimer - dt);
        if (v.emoteTimer === 0) v.emote = null;
      }
      const dx = v.tx - v.gx;
      const dy = v.ty - v.gy;
      const d = Math.hypot(dx, dy);
      const spd = s.feverTimer > 0 ? 2.5 : 1.78;

      if (d >= 0.14) {
        v.gx += (dx / d) * spd * dt;
        v.gy += (dy / d) * spd * dt;
      } else if (v.phase === 'to_gate') {
        v.phase = 'to_fac';
        v.tx = v.destGx + 0.22;
        v.ty = v.destGy + 0.25;
      } else if (v.phase === 'to_fac') {
        v.stay -= dt;
        if (v.stay <= 0) {
          const tile = s.tiles[v.targetIdx];
          if (tile) {
            const f = g.facilities.find((x) => x.id === tile.facId);
            if (f) {
              const feverMult = s.feverTimer > 0 ? 1.55 : 1.0;
              const burstMult = s.burstTimer > 0 ? 1.35 : 1.0;
              const earn = Math.round(
                f.income * (1 + (tile.lv - 1) * 0.42) * mults[v.targetIdx] * feverMult * burstMult
              );
              s.cash += earn;
              tile.visits += 1;
              if (Math.random() < 0.36) s.res += f.res;
              v.emote = 'heart';
              v.emoteTimer = 1.8;

              if (s.feverTimer <= 0) {
                s.fever = Math.min(100, s.fever + 7);
                if (s.fever >= 100) {
                  s.feverTimer = 20;
                  sfx.fanfare();
                  document.getElementById('iso-viewport-frame').classList.add('is-fever');
                  pushLog(`🌈 ${g.terms.fever} FEVER 启动！客流激增，全馆产出×1.55！`);
                  toast(`🌈 ${g.terms.fever} FEVER 启动！全馆产出×1.55！`);
                } else {
                  sfx.coin();
                }
              } else {
                sfx.coin();
              }
              const pos = gridToIso(v.gx, v.gy);
              addFloater(pos.x, pos.y - 24, `+¥${earn}`, '#fff4bd', '#7c3f00');
            }
          }
          if (g.hasDeckBoss && rt.boss.active) {
            v.phase = 'boss_raid';
            v.tx = 5.9;
            v.ty = 2.6;
            v.stay = 0.75;
          } else {
            v.phase = 'to_exit';
            v.tx = 3;
            v.ty = 6.1;
          }
        }
      } else if (v.phase === 'boss_raid') {
        v.stay -= dt;
        if (v.stay <= 0) {
          if (rt.boss.active) {
            const dmg = 145 + s.combosFound.length * 38;
            rt.boss.hp = Math.max(0, rt.boss.hp - dmg);
            const bp = gridToIso(6.15, 2.5);
            addFloater(bp.x, bp.y - 34, `-${dmg}!`, '#ffe0dc', '#b82518');
            if (rt.boss.hp <= 0) {
              rt.boss.active = false;
              rt.boss.respawn = 8;
              const bounty = 820 + s.year * 160;
              s.cash += bounty;
              s.res += 4;
              sfx.combo();
              pushLog(`⚔️ 水手团齐射击败登船箱头海怪，夺得秘宝赏金 +¥${bounty}！`);
              addFloater(bp.x, bp.y - 44, `讨伐成功! +¥${bounty}`, '#fff3b0', '#7a3b00');
            }
          }
          v.phase = 'to_exit';
          v.tx = 3;
          v.ty = 6.1;
        }
      } else if (v.phase === 'to_exit') {
        v.phase = 'leave';
        const goRight = Math.random() < 0.5;
        v.tx = goRight ? 6.4 : -0.3;
        v.ty = goRight ? 0.2 : 6.2;
      } else {
        rt.guests.splice(i, 1);
      }
    }

    for (let i = rt.floaters.length - 1; i >= 0; i--) {
      rt.floaters[i].y -= 16 * rawDt;
      rt.floaters[i].life -= rawDt;
      if (rt.floaters[i].life <= 0) rt.floaters.splice(i, 1);
    }
  }

  const lowBuf = document.createElement('canvas');
  lowBuf.width = NATIVE_W;
  lowBuf.height = NATIVE_H;
  const lowCtx = lowBuf.getContext('2d');
  lowCtx.imageSmoothingEnabled = false;

  const dispCanvas = document.getElementById('iso-canvas');
  const dispCtx = dispCanvas.getContext('2d');
  dispCtx.imageSmoothingEnabled = false;

  function drawIsoDiamondOutline(ctx, cx, cy, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - HALF_H);
    ctx.lineTo(cx + HALF_W, cy);
    ctx.lineTo(cx, cy + HALF_H);
    ctx.lineTo(cx - HALF_W, cy);
    ctx.closePath();
    ctx.stroke();
  }

  function drawGalleonHullAndWake(ctx, t) {
    const topC = gridToIso(0, 0);
    const leftC = gridToIso(0, 6);
    const rightC = gridToIso(6, 0);
    const botC = gridToIso(6, 6);
    const hullDepth = 26;

    const prowX = leftC.x - HALF_W - 34;
    const prowY = leftC.y - 12;
    const bowTopX = topC.x - 28;
    const bowTopY = topC.y - 4;

    const pulse = prefersReducedMotion.matches ? 0 : Math.round(Math.sin(t * 4) * 2);
    ctx.strokeStyle = '#d9f6ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(prowX - 8 - pulse, prowY + 18);
    ctx.lineTo(leftC.x - HALF_W - 10, leftC.y + hullDepth + 3);
    ctx.lineTo(botC.x, botC.y + HALF_H + hullDepth + 6 + pulse);
    ctx.lineTo(rightC.x + HALF_W + 14 + pulse, rightC.y + hullDepth + 2);
    ctx.stroke();

    ctx.fillStyle = '#ba7d41';
    ctx.beginPath();
    ctx.moveTo(topC.x, topC.y - HALF_H);
    ctx.lineTo(bowTopX, bowTopY);
    ctx.lineTo(prowX, prowY);
    ctx.lineTo(leftC.x - HALF_W, leftC.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c3414';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#7d4820';
    ctx.beginPath();
    ctx.moveTo(prowX, prowY);
    ctx.lineTo(leftC.x - HALF_W, leftC.y);
    ctx.lineTo(leftC.x - HALF_W - 4, leftC.y + hullDepth - 3);
    ctx.lineTo(prowX + 12, prowY + 18);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#8c5326';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(prowX + 4, prowY - 1);
    ctx.lineTo(prowX - 18, prowY - 11);
    ctx.stroke();
    ctx.fillStyle = '#ffca38';
    ctx.fillRect(prowX - 5, prowY + 1, 6, 5);

    ctx.fillStyle = '#8c5326';
    ctx.beginPath();
    ctx.moveTo(leftC.x - HALF_W, leftC.y);
    ctx.lineTo(botC.x, botC.y + HALF_H);
    ctx.lineTo(botC.x, botC.y + HALF_H + hullDepth);
    ctx.lineTo(leftC.x - HALF_W - 4, leftC.y + hullDepth - 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#693c18';
    ctx.beginPath();
    ctx.moveTo(botC.x, botC.y + HALF_H);
    ctx.lineTo(rightC.x + HALF_W, rightC.y);
    ctx.lineTo(rightC.x + HALF_W, rightC.y + hullDepth - 3);
    ctx.lineTo(botC.x, botC.y + HALF_H + hullDepth);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffca38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(prowX + 6, prowY + 7);
    ctx.lineTo(leftC.x - HALF_W - 2, leftC.y + 8);
    ctx.lineTo(botC.x, botC.y + HALF_H + 8);
    ctx.lineTo(rightC.x + HALF_W + 3, rightC.y + 8);
    ctx.stroke();

    for (let gp = 1; gp <= 5; gp++) {
      const f = gp / 6;
      const gx = Math.round((leftC.x - HALF_W) * (1 - f) + botC.x * f);
      const gy = Math.round(leftC.y * (1 - f) + (botC.y + HALF_H) * f) + 12;
      ctx.fillStyle = '#ffca38';
      ctx.fillRect(gx - 4, gy - 1, 8, 7);
      ctx.fillStyle = '#1f140d';
      ctx.fillRect(gx - 3, gy, 6, 5);
    }
    for (let gp = 1; gp <= 4; gp++) {
      const f = gp / 5;
      const gx = Math.round(botC.x * (1 - f) + (rightC.x + HALF_W) * f);
      const gy = Math.round((botC.y + HALF_H) * (1 - f) + rightC.y * f) + 12;
      ctx.fillStyle = '#d9a416';
      ctx.fillRect(gx - 4, gy - 1, 7, 7);
      ctx.fillStyle = '#170f0a';
      ctx.fillRect(gx - 3, gy, 5, 5);
    }

    ctx.fillStyle = '#b5763c';
    ctx.beginPath();
    ctx.moveTo(topC.x, topC.y - HALF_H - 18);
    ctx.lineTo(leftC.x - HALF_W, leftC.y - 18);
    ctx.lineTo(leftC.x - HALF_W, leftC.y);
    ctx.lineTo(topC.x, topC.y - HALF_H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#965e2b';
    ctx.beginPath();
    ctx.moveTo(topC.x, topC.y - HALF_H - 22);
    ctx.lineTo(rightC.x + HALF_W, rightC.y - 22);
    ctx.lineTo(rightC.x + HALF_W, rightC.y);
    ctx.lineTo(topC.x, topC.y - HALF_H);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#4a2910';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftC.x - HALF_W, leftC.y - 18);
    ctx.lineTo(topC.x, topC.y - HALF_H - 18);
    ctx.lineTo(rightC.x + HALF_W, rightC.y - 22);
    ctx.stroke();

    ctx.fillStyle = '#ffdf5e';
    ctx.fillRect(rightC.x + HALF_W - 2, rightC.y - 30, 6, 8);
    ctx.strokeStyle = '#4a2910';
    ctx.strokeRect(rightC.x + HALF_W - 2, rightC.y - 30, 6, 8);
  }

  function drawDollhouseCutawayWalls(ctx, g) {
    const topC = gridToIso(0, 0);
    const leftC = gridToIso(0, 5);
    const rightC = gridToIso(5, 0);
    const wallH = 25;

    ctx.fillStyle = g.wallFill;
    ctx.beginPath();
    ctx.moveTo(topC.x, topC.y - HALF_H - wallH);
    ctx.lineTo(leftC.x - HALF_W, leftC.y - wallH);
    ctx.lineTo(leftC.x - HALF_W, leftC.y);
    ctx.lineTo(topC.x, topC.y - HALF_H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = g.wallShade;
    ctx.beginPath();
    ctx.moveTo(topC.x, topC.y - HALF_H - wallH);
    ctx.lineTo(rightC.x + HALF_W, rightC.y - wallH);
    ctx.lineTo(rightC.x + HALF_W, rightC.y);
    ctx.lineTo(topC.x, topC.y - HALF_H);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#5c361a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftC.x - HALF_W, leftC.y - wallH);
    ctx.lineTo(topC.x, topC.y - HALF_H - wallH);
    ctx.lineTo(rightC.x + HALF_W, rightC.y - wallH);
    ctx.stroke();

    ctx.strokeStyle = '#a36836';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftC.x - HALF_W, leftC.y - wallH - 1);
    ctx.lineTo(topC.x, topC.y - HALF_H - wallH - 1);
    ctx.lineTo(rightC.x + HALF_W, rightC.y - wallH - 1);
    ctx.stroke();

    for (let step = 0; step <= 5; step++) {
      const lp = gridToIso(0, step);
      ctx.fillStyle = '#6e401f';
      ctx.fillRect(lp.x - 1, lp.y - HALF_H - wallH, 2, wallH);
      if (step % 2 === 1) {
        ctx.fillStyle = '#c4f0ff';
        ctx.fillRect(lp.x - 18, lp.y - HALF_H - 17, 11, 8);
        ctx.strokeStyle = '#6e401f';
        ctx.strokeRect(lp.x - 18, lp.y - HALF_H - 17, 11, 8);
      }

      const rp = gridToIso(step, 0);
      ctx.fillStyle = '#6e401f';
      ctx.fillRect(rp.x - 1, rp.y - HALF_H - wallH, 2, wallH);
      if (step % 2 === 1) {
        ctx.fillStyle = '#aee6fc';
        ctx.fillRect(rp.x + 7, rp.y - HALF_H - 17, 11, 8);
        ctx.strokeStyle = '#6e401f';
        ctx.strokeRect(rp.x + 7, rp.y - HALF_H - 17, 11, 8);
      }
    }
  }

  function renderIsometricScene(now) {
    const t = now / 1000;
    const animPhase = prefersReducedMotion.matches ? 0 : (Math.floor(t * 2.5) % 2);
    const g = cfg();
    const s = sv();

    if (g.exteriorFloor === 'ocean') {
      lowCtx.fillStyle = '#63c5ff';
      lowCtx.fillRect(0, 0, NATIVE_W, 58);
      lowCtx.fillStyle = '#2d8fd9';
      lowCtx.fillRect(0, 58, NATIVE_W, NATIVE_H - 58);
      const wShift = prefersReducedMotion.matches ? 0 : (Math.floor(t * 12) % 36);
      lowCtx.fillStyle = '#a8e8ff';
      for (let wy = 68; wy < NATIVE_H; wy += 24) {
        for (let wx = -24; wx < NATIVE_W; wx += 52) {
          lowCtx.fillRect(wx + wShift + (wy % 16), wy, 12, 2);
        }
      }
    } else {
      lowCtx.fillStyle = s.feverTimer > 0 ? '#ffd89c' : '#80d4ff';
      lowCtx.fillRect(0, 0, NATIVE_W, 54);
      lowCtx.fillStyle = '#c4ecff';
      lowCtx.fillRect(0, 36, NATIVE_W, 20);
      lowCtx.fillStyle = '#72d44c';
      lowCtx.fillRect(0, 54, NATIVE_W, NATIVE_H - 54);
      lowCtx.fillStyle = '#65c441';
      lowCtx.fillRect(0, 74, NATIVE_W, NATIVE_H - 74);
    }

    lowCtx.fillStyle = '#ffffff';
    const cOff = prefersReducedMotion.matches ? 0 : Math.floor(t * 7) % NATIVE_W;
    [[48, 14, 38], [250, 11, 48], [440, 18, 34]].forEach(([cx, cy, cw]) => {
      const rx = (cx + cOff) % (NATIVE_W + 60) - 30;
      lowCtx.fillRect(rx, cy, cw, 6);
      lowCtx.fillRect(rx + 7, cy - 4, cw - 14, 4);
    });

    if (g.id === 'pirate') {
      drawGalleonHullAndWake(lowCtx, t);
      const mastSpr = SPR.getPropSprite('mast');
      [[0.8, -0.2], [3.8, -0.2]].forEach(([mx, my]) => {
        const mp = gridToIso(mx, my);
        lowCtx.strokeStyle = 'rgba(74, 41, 16, 0.65)';
        lowCtx.lineWidth = 1;
        lowCtx.beginPath();
        lowCtx.moveTo(mp.x, mp.y - 46);
        lowCtx.lineTo(mp.x - 18, mp.y - 6);
        lowCtx.moveTo(mp.x, mp.y - 46);
        lowCtx.lineTo(mp.x + 18, mp.y - 4);
        lowCtx.stroke();
        lowCtx.drawImage(mastSpr, Math.round(mp.x - 24), Math.round(mp.y - 62));
      });
    } else {
      const propSpr = SPR.getPropSprite(g.propStyle);
      [[-1.6, 1.5], [-1.6, 4.1], [1.5, -1.6], [4.1, -1.6]].forEach(([tx, ty]) => {
        const tp = gridToIso(tx, ty);
        lowCtx.drawImage(propSpr, Math.round(tp.x - 24), Math.round(tp.y - 52));
      });
      drawDollhouseCutawayWalls(lowCtx, g);
    }

    for (let sum = 0; sum <= (WORLD_SIZE - 1) * 2; sum++) {
      for (let gx = 0; gx < WORLD_SIZE; gx++) {
        const gy = sum - gx;
        if (gy < 0 || gy >= WORLD_SIZE) continue;
        const pos = gridToIso(gx, gy);
        const isIndoor = gx < BUILD_SIZE && gy < BUILD_SIZE;
        const style = isIndoor
          ? g.floorStyle
          : (g.id === 'pirate' ? 'pirate' : 'promenade');
        const spr = SPR.getFloorTile(style, (gx + gy) & 1);
        lowCtx.drawImage(spr, pos.x - 33, pos.y - 17);
      }
    }

    if (g.id !== 'pirate') {
      const bLeft = gridToIso(0, 5);
      const gL = gridToIso(2, 5);
      const gR = gridToIso(3, 5);
      const bBot = gridToIso(5, 5);
      const bRight = gridToIso(5, 0);
      lowCtx.fillStyle = '#8c6239';
      lowCtx.beginPath();
      lowCtx.moveTo(bLeft.x - HALF_W, bLeft.y);
      lowCtx.lineTo(gL.x, gL.y + HALF_H);
      lowCtx.lineTo(gL.x, gL.y + HALF_H + 5);
      lowCtx.lineTo(bLeft.x - HALF_W, bLeft.y + 5);
      lowCtx.closePath();
      lowCtx.fill();

      lowCtx.beginPath();
      lowCtx.moveTo(gR.x, gR.y + HALF_H);
      lowCtx.lineTo(bBot.x, bBot.y + HALF_H);
      lowCtx.lineTo(bBot.x, bBot.y + HALF_H + 5);
      lowCtx.lineTo(gR.x, gR.y + HALF_H + 5);
      lowCtx.closePath();
      lowCtx.fill();

      lowCtx.fillStyle = '#694726';
      lowCtx.beginPath();
      lowCtx.moveTo(bBot.x, bBot.y + HALF_H);
      lowCtx.lineTo(bRight.x + HALF_W, bRight.y);
      lowCtx.lineTo(bRight.x + HALF_W, bRight.y + 5);
      lowCtx.lineTo(bBot.x, bBot.y + HALF_H + 5);
      lowCtx.closePath();
      lowCtx.fill();

      const propSpr = SPR.getPropSprite(g.propStyle);
      [[1.8, 7.6], [7.6, 1.8]].forEach(([tx, ty]) => {
        const tp = gridToIso(tx, ty);
        lowCtx.fillStyle = 'rgba(30, 58, 20, 0.22)';
        lowCtx.fillRect(Math.round(tp.x - 8), Math.round(tp.y + 1), 16, 4);
        lowCtx.drawImage(propSpr, Math.round(tp.x - 24), Math.round(tp.y - 50));
      });
    }

    const hoverHits = previewHoverSynergies(rt.hoverGx, rt.hoverGy, rt.brushId);
    if (rt.hoverGx >= 0 && rt.hoverGx < BUILD_SIZE && rt.hoverGy >= 0 && rt.hoverGy < BUILD_SIZE) {
      const hp = gridToIso(rt.hoverGx, rt.hoverGy);
      drawIsoDiamondOutline(lowCtx, hp.x, hp.y, '#ef5b46');
    }

    const { mults, pairs } = evaluateCombos(master.active, false);
    const drawList = [];

    for (let gy = 0; gy < BUILD_SIZE; gy++) {
      for (let gx = 0; gx < BUILD_SIZE; gx++) {
        const idx = gy * BUILD_SIZE + gx;
        const tObj = s.tiles[idx];
        if (tObj) {
          const f = g.facilities.find((x) => x.id === tObj.facId);
          if (f) {
            const pos = gridToIso(gx, gy);
            drawList.push({
              depth: gx + gy,
              kind: 'fac',
              f,
              synergy: mults[idx] > 1.01,
              selected: rt.selIdx === idx,
              x: pos.x,
              y: pos.y
            });
          }
        } else if (gx === rt.hoverGx && gy === rt.hoverGy && rt.brushId) {
          const f = g.facilities.find((x) => x.id === rt.brushId);
          if (f) {
            const pos = gridToIso(gx, gy);
            drawList.push({
              depth: gx + gy,
              kind: 'ghost',
              f,
              x: pos.x,
              y: pos.y
            });
          }
        }
      }
    }

    rt.workers.forEach((w) => {
      const pos = gridToIso(w.gx, w.gy);
      drawList.push({
        depth: w.gx + w.gy + 0.25,
        kind: 'chibi',
        shirt: w.shirt,
        hat: w.hat,
        burst: s.burstTimer > 0,
        emote: w.emote,
        frame: prefersReducedMotion.matches ? 0 : (Math.floor(w.anim) % 3),
        x: pos.x,
        y: pos.y
      });
    });

    rt.guests.forEach((v) => {
      const pos = gridToIso(v.gx, v.gy);
      drawList.push({
        depth: v.gx + v.gy + 0.25,
        kind: 'chibi',
        shirt: v.shirt,
        hat: v.hat,
        burst: false,
        emote: v.emote,
        frame: prefersReducedMotion.matches ? 0 : (Math.floor(v.anim) % 3),
        x: pos.x,
        y: pos.y
      });
    });

    if (g.id !== 'pirate') {
      const gp = gridToIso(2.75, 5.45);
      drawList.push({
        depth: 2.75 + 5.45 + 0.15,
        kind: 'gate',
        gateColor: g.gateColor,
        x: gp.x,
        y: gp.y
      });
    }

    if (g.hasDeckBoss && rt.boss.active) {
      const bp = gridToIso(6.05, 2.6);
      drawList.push({
        depth: 6.05 + 2.6 + 0.3,
        kind: 'boss',
        x: bp.x,
        y: bp.y
      });
    }

    drawList.sort((a, b) => a.depth - b.depth);

    drawList.forEach((item) => {
      if (item.kind === 'fac') {
        if (item.synergy || item.selected) {
          drawIsoDiamondOutline(lowCtx, item.x, item.y, item.selected ? '#ffffff' : '#ffca38');
        }
        const spr = SPR.getFacilitySprite(item.f.arch, item.f.c1, item.f.c2, item.f.c3, animPhase);
        lowCtx.drawImage(spr, Math.round(item.x - 42), Math.round(item.y - 62));
      } else if (item.kind === 'gate') {
        const gSpr = SPR.getIsoGateSprite(item.gateColor);
        lowCtx.drawImage(gSpr, Math.round(item.x - 34), Math.round(item.y - 50));
      } else if (item.kind === 'ghost') {
        lowCtx.save();
        lowCtx.globalAlpha = 0.65;
        const spr = SPR.getFacilitySprite(item.f.arch, item.f.c1, item.f.c2, item.f.c3, 0);
        lowCtx.drawImage(spr, Math.round(item.x - 42), Math.round(item.y - 62));
        lowCtx.restore();
      } else if (item.kind === 'chibi') {
        lowCtx.fillStyle = 'rgba(40, 24, 12, 0.26)';
        lowCtx.fillRect(Math.round(item.x - 5), Math.round(item.y - 1), 10, 3);
        if (item.burst) {
          lowCtx.fillStyle = 'rgba(239, 91, 70, 0.42)';
          lowCtx.fillRect(Math.round(item.x - 9), Math.round(item.y - 25), 18, 23);
        }
        const spr = SPR.getChibiSprite(item.shirt, item.hat, item.frame);
        lowCtx.drawImage(spr, Math.round(item.x - 12), Math.round(item.y - 26));
        if (item.emote) {
          const bSpr = SPR.getEmoteBubble(item.emote);
          lowCtx.drawImage(bSpr, Math.round(item.x - 8), Math.round(item.y - 43));
        }
      } else if (item.kind === 'boss') {
        lowCtx.fillStyle = 'rgba(30, 15, 10, 0.32)';
        lowCtx.fillRect(Math.round(item.x - 11), Math.round(item.y - 2), 22, 5);
        const bSpr = SPR.getBossSprite(animPhase);
        lowCtx.drawImage(bSpr, Math.round(item.x - 20), Math.round(item.y - 38));
        lowCtx.fillStyle = '#24140a';
        lowCtx.fillRect(Math.round(item.x - 15), Math.round(item.y - 44), 30, 5);
        const hpW = Math.max(2, Math.round((rt.boss.hp / rt.boss.maxHp) * 28));
        lowCtx.fillStyle = '#4ec244';
        lowCtx.fillRect(Math.round(item.x - 14), Math.round(item.y - 43), hpW, 3);
      }
    });

    if (!prefersReducedMotion.matches) {
      lowCtx.fillStyle = SEASONS[s.season].petal;
      for (let i = 0; i < 16; i++) {
        const px = (i * 59 + Math.floor(t * 18)) % NATIVE_W;
        const py = (i * 37 + Math.floor(t * 22)) % NATIVE_H;
        lowCtx.fillRect(px, py, 2, 2);
      }
    }

    dispCtx.imageSmoothingEnabled = false;
    dispCtx.clearRect(0, 0, 1152, 720);

    const z = master.zoom;
    const srcW = Math.round(NATIVE_W / z);
    const srcH = Math.round(NATIVE_H / z);
    const srcX = Math.round((NATIVE_W - srcW) / 2);
    const srcY = Math.round((NATIVE_H - srcH) / 2 + (z > 1 ? 8 : 0));
    dispCtx.drawImage(lowBuf, srcX, srcY, srcW, srcH, 0, 0, 1152, 720);

    const toScreenX = (nx) => ((nx - srcX) / srcW) * 1152;
    const toScreenY = (ny) => ((ny - srcY) / srcH) * 720;

    pairs.forEach((pr) => {
      const p1 = gridToIso(pr.x1, pr.y1);
      const p2 = gridToIso(pr.x2, pr.y2);
      const mx = toScreenX((p1.x + p2.x) / 2);
      const my = toScreenY((p1.y + p2.y) / 2 - 20);
      drawCalloutPill(dispCtx, mx, my, '★连携', '#ffca38', '#361c04');
    });

    if (hoverHits.length > 0) {
      const hp = gridToIso(rt.hoverGx, rt.hoverGy);
      hoverHits.forEach((hit) => {
        const np = gridToIso(hit.nx, hit.ny);
        dispCtx.save();
        dispCtx.strokeStyle = '#ef5b46';
        dispCtx.lineWidth = 3;
        dispCtx.setLineDash([6, 4]);
        dispCtx.beginPath();
        dispCtx.moveTo(toScreenX(hp.x), toScreenY(hp.y - 12));
        dispCtx.lineTo(toScreenX(np.x), toScreenY(np.y - 12));
        dispCtx.stroke();
        dispCtx.restore();
        drawCalloutPill(
          dispCtx,
          toScreenX((hp.x + np.x) / 2),
          toScreenY((hp.y + np.y) / 2 - 26),
          `✨${g.terms.synergy}:${hit.name}`,
          '#ef5b46',
          '#ffffff'
        );
      });
    }

    rt.floaters.forEach((fl) => {
      drawCalloutPill(dispCtx, toScreenX(fl.x), toScreenY(fl.y), fl.text, fl.bg, fl.fg);
    });
  }

  function drawCalloutPill(ctx, cx, cy, text, bg, fg) {
    ctx.save();
    ctx.font = '800 15px "Inter", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif';
    const tw = Math.ceil(ctx.measureText(text).width);
    const pw = tw + 14;
    const ph = 22;
    const x = Math.round(cx - pw / 2);
    const y = Math.round(cy - ph / 2);

    ctx.fillStyle = '#361c04';
    ctx.fillRect(x - 2, y - 2, pw + 4, ph + 4);
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, pw, ph);
    ctx.fillStyle = fg;
    ctx.fillText(text, x + 7, y + 16);
    ctx.restore();
  }

  const hubBuf = document.createElement('canvas');
  hubBuf.width = 300;
  hubBuf.height = 106;
  const hubCtx = hubBuf.getContext('2d');
  hubCtx.imageSmoothingEnabled = false;

  function renderHubPreviews(now) {
    if (rt.view !== 'hub') return;
    const t = now / 1000;
    const phase = prefersReducedMotion.matches ? 0 : (Math.floor(t * 2.5) % 2);

    Object.keys(GAMES).forEach((key) => {
      const outCvs = rt.hubCanvases[key];
      if (!outCvs) return;
      const g = GAMES[key];

      if (g.exteriorFloor === 'ocean') {
        hubCtx.fillStyle = '#63c5ff';
        hubCtx.fillRect(0, 0, 300, 38);
        hubCtx.fillStyle = '#2d8fd9';
        hubCtx.fillRect(0, 38, 300, 68);
        hubCtx.fillStyle = '#a8e8ff';
        for (let wx = 12; wx < 290; wx += 48) {
          hubCtx.fillRect(wx, 50 + (wx % 12), 10, 2);
        }
      } else {
        hubCtx.fillStyle = '#84d4ff';
        hubCtx.fillRect(0, 0, 300, 38);
        hubCtx.fillStyle = '#72d44c';
        hubCtx.fillRect(0, 36, 300, 70);
      }

      const ox = 146;
      const oy = 50;

      hubCtx.fillStyle = g.wallFill;
      hubCtx.beginPath();
      hubCtx.moveTo(ox, oy - 32);
      hubCtx.lineTo(ox - 64, oy);
      hubCtx.lineTo(ox - 64, oy + 16);
      hubCtx.lineTo(ox, oy - 16);
      hubCtx.closePath();
      hubCtx.fill();

      hubCtx.fillStyle = g.wallShade;
      hubCtx.beginPath();
      hubCtx.moveTo(ox, oy - 32);
      hubCtx.lineTo(ox + 96, oy + 16);
      hubCtx.lineTo(ox + 96, oy + 32);
      hubCtx.lineTo(ox, oy - 16);
      hubCtx.closePath();
      hubCtx.fill();

      hubCtx.strokeStyle = '#5c361a';
      hubCtx.lineWidth = 2;
      hubCtx.beginPath();
      hubCtx.moveTo(ox - 64, oy);
      hubCtx.lineTo(ox, oy - 32);
      hubCtx.lineTo(ox + 96, oy + 16);
      hubCtx.stroke();

      for (let sum = 0; sum <= 3; sum++) {
        for (let gx = 0; gx < 3; gx++) {
          const gy = sum - gx;
          if (gy < 0 || gy >= 2) continue;
          const px = ox + (gx - gy) * 32;
          const py = oy + (gx + gy) * 16;
          hubCtx.drawImage(SPR.getFloorTile(g.floorStyle, (gx + gy) & 1), px - 33, py - 17);
        }
      }

      const prop = SPR.getPropSprite(g.propStyle);
      hubCtx.drawImage(prop, 14, 26);
      if (!g.hasDeckBoss) {
        hubCtx.drawImage(prop, 240, 28);
      }

      [[0, 0, 0], [2, 0, 2], [1, 1, 1]].forEach(([gx, gy, fi]) => {
        const f = g.facilities[fi];
        const px = ox + (gx - gy) * 32;
        const py = oy + (gx + gy) * 16;
        hubCtx.drawImage(SPR.getFacilitySprite(f.arch, f.c1, f.c2, f.c3, phase), px - 42, py - 62);
      });

      if (g.hasDeckBoss) {
        hubCtx.drawImage(SPR.getBossSprite(phase), 246, 50);
      }

      for (let c = 0; c < 3; c++) {
        const wx = 58 + ((c * 64 + Math.floor(t * (14 + c * 3))) % 176);
        const wy = 94 + (c % 2) * 3;
        const frame = prefersReducedMotion.matches ? 0 : ((Math.floor(t * 6) + c) % 3);
        const st = g.staff[c === 2 ? 3 : c];
        hubCtx.drawImage(SPR.getChibiSprite(st.shirt, st.hat, frame), wx - 12, wy - 27);
      }

      const octx = outCvs.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.drawImage(hubBuf, 0, 0, outCvs.width, outCvs.height);
    });
  }

  function renderHub() {
    const grid = document.getElementById('hub-grid');
    grid.textContent = '';
    rt.hubCanvases = {};

    let trophiesAll = 0;
    Object.values(master.saves).forEach((s) => { trophiesAll += s.trophies.length; });
    document.getElementById('hub-trophy-total').textContent = `总殿堂奖杯 ${trophiesAll} / 18`;

    Object.values(GAMES).forEach((g) => {
      const s = master.saves[g.id];
      evaluateCombos(g.id, false);
      const pop = calcPopularity(g.id);

      const card = document.createElement('article');
      card.className = 'hub-card';

      const cvs = document.createElement('canvas');
      cvs.className = 'hub-card-canvas';
      cvs.width = 600;
      cvs.height = 212;
      cvs.addEventListener('click', () => launchGame(g.id));
      rt.hubCanvases[g.id] = cvs;

      const body = document.createElement('div');
      body.className = 'hub-card-body';

      const tRow = document.createElement('div');
      tRow.className = 'hub-title-row';
      const h3 = document.createElement('h3');
      h3.textContent = g.title;
      const sn = document.createElement('span');
      sn.className = 'hub-season-text';
      sn.textContent = `${s.year}年 · ${SEASONS[s.season].name}`;
      tRow.appendChild(h3);
      tRow.appendChild(sn);

      const p = document.createElement('p');
      p.className = 'hub-desc';
      p.textContent = g.desc;

      const strip = document.createElement('div');
      strip.className = 'hub-stats-strip';
      [
        ['经营资金', `¥${s.cash.toLocaleString()}`],
        [`${g.terms.pop} / 连携`, `⭐${pop} · ${s.combosFound.length}/6`],
        ['大赛奖杯', `🏆 ${s.trophies.length}/3`]
      ].forEach(([lbl, val]) => {
        const d = document.createElement('div');
        d.className = 'hub-stat';
        const sp = document.createElement('span');
        sp.textContent = lbl;
        const st = document.createElement('strong');
        st.textContent = val;
        d.appendChild(sp);
        d.appendChild(st);
        strip.appendChild(d);
      });

      const foot = document.createElement('div');
      foot.className = 'hub-card-foot';
      const hl = document.createElement('span');
      hl.className = 'hub-highlights';
      hl.textContent = g.highlights;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'k-btn k-btn-gold';
      btn.textContent = s.played ? '继续经营' : '进入沙盘';
      btn.addEventListener('click', () => launchGame(g.id));
      foot.appendChild(hl);
      foot.appendChild(btn);

      body.appendChild(tRow);
      body.appendChild(p);
      body.appendChild(strip);
      body.appendChild(foot);

      card.appendChild(cvs);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function launchGame(gameId) {
    if (!GAMES[gameId]) return;
    master.active = gameId;
    rt.view = 'game';
    document.body.dataset.view = 'game';
    document.getElementById('game-select').value = gameId;
    document.getElementById('top-brand-title').textContent = GAMES[gameId].shortTitle;

    rt.brushId = GAMES[gameId].facilities[0].id;
    rt.selIdx = null;
    rt.guests = [];
    rt.floaters = [];
    rt.boss = { active: true, hp: 650, maxHp: 650, respawn: 0 };
    rebuildWorkerActors();
    evaluateCombos(gameId, false);
    initSynthSlots();
    syncUI();
    sfx.place();
    saveAll();
  }

  function goHub() {
    rt.view = 'hub';
    document.body.dataset.view = 'hub';
    document.getElementById('top-brand-title').textContent = '开罗风模拟经营典藏集';
    renderHub();
    saveAll();
  }

  function initSynthSlots() {
    const g = cfg();
    const fill = (id, arr) => {
      const el = document.getElementById(id);
      el.textContent = '';
      arr.forEach((txt, idx) => {
        const o = document.createElement('option');
        o.value = String(idx);
        o.textContent = txt;
        el.appendChild(o);
      });
    };
    fill('slot-base', g.slot1);
    fill('slot-core', g.slot2);
    fill('slot-top', g.slot3);
    updateSynthPreview();
  }

  function syncHudFast() {
    if (rt.view !== 'game') return;
    const g = cfg();
    const s = sv();
    const sn = SEASONS[s.season];
    document.getElementById('hud-date').textContent = `${s.year}年 ${sn.icon}${sn.name}${s.week}周`;
    document.getElementById('hud-cash').textContent = `¥${Math.floor(s.cash).toLocaleString()}`;
    document.getElementById('hud-res-lbl').textContent = g.terms.res.slice(2);
    document.getElementById('hud-res').textContent = `${Math.floor(s.res)}`;
    document.getElementById('hud-pop-lbl').textContent = g.terms.pop.slice(2);
    document.getElementById('hud-pop').textContent = `${calcPopularity(master.active)}`;
    document.getElementById('hud-fever').textContent = s.feverTimer > 0
      ? `FEVER ${Math.ceil(s.feverTimer)}s`
      : `${Math.floor(s.fever)}%`;

    document.getElementById('quick-combo-stat').textContent = `${g.terms.synergy} ${s.combosFound.length}/6`;
    document.getElementById('quick-staff-stat').textContent = `团队熟巧 ${calcStaffSkill(master.active)}${s.burstTimer > 0 ? ' (🔥爆气)' : ''}`;
    document.getElementById('quick-royalty-stat').textContent = `${g.terms.royalty} +¥${calcRoyalty(master.active)}`;
    document.getElementById('quick-demo-btn').textContent = g.terms.demoBtn;

    if (s.synthJob) {
      document.getElementById('synth-prog-wrap').hidden = false;
      document.getElementById('start-synth-btn').disabled = true;
      document.getElementById('synth-prog-text').textContent = `打磨《${s.synthJob.name}》 ${Math.min(99, Math.floor(s.synthJob.prog))}%`;
      document.getElementById('synth-qual-text').textContent = `品质 ${s.synthJob.qual}`;
      document.getElementById('synth-prog-bar').style.width = `${Math.min(100, s.synthJob.prog)}%`;
    } else {
      document.getElementById('synth-prog-wrap').hidden = true;
      document.getElementById('start-synth-btn').disabled = false;
    }
  }

  function syncTileBar() {
    const g = cfg();
    const s = sv();
    const title = document.getElementById('tile-info-title');
    const sub = document.getElementById('tile-info-sub');
    const btns = document.getElementById('tile-info-btns');
    btns.textContent = '';

    if (rt.selIdx !== null && s.tiles[rt.selIdx]) {
      const tObj = s.tiles[rt.selIdx];
      const f = g.facilities.find((x) => x.id === tObj.facId);
      const { mults, namesAt } = evaluateCombos(master.active, false);
      const earn = Math.round(f.income * (1 + (tObj.lv - 1) * 0.42) * mults[rt.selIdx]);
      title.textContent = `【${f.name} Lv.${tObj.lv}】 ${g.terms.fee} ¥${earn} (倍率 ${Math.round(mults[rt.selIdx] * 100)}%)`;
      sub.textContent = namesAt[rt.selIdx].length
        ? `已触发${g.terms.synergy}：${namesAt[rt.selIdx].join('、')} · 累计运转 ${tObj.visits} 次`
        : `周围尚无契合设施 · 累计运转 ${tObj.visits} 次`;

      if (tObj.lv < 5) {
        const cost = Math.round(f.cost * 0.85 * tObj.lv);
        const up = document.createElement('button');
        up.type = 'button';
        up.className = 'k-btn k-btn-gold';
        up.textContent = `升级 Lv.${tObj.lv + 1} (¥${cost.toLocaleString()})`;
        up.addEventListener('click', () => upgradeFacility(rt.selIdx));
        btns.appendChild(up);
      }
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'k-btn';
      del.textContent = '拆除改建';
      del.addEventListener('click', () => removeFacility(rt.selIdx));
      btns.appendChild(del);
    } else {
      const f = g.facilities.find((x) => x.id === rt.brushId);
      if (f) {
        title.textContent = `建造画笔：【${f.name}】 (造价 ¥${f.cost.toLocaleString()} · ${g.terms.fee} ¥${f.income} · 魅力 +${f.appeal})`;
        sub.textContent = `在上方 2.5D 剖面沙盘移动预览，靠近契合设施将自动亮起「${g.terms.synergy}预兆」连线`;
      }
    }
  }

  function syncUI() {
    if (rt.view !== 'game') return;
    const g = cfg();
    const s = sv();

    syncHudFast();
    syncTileBar();

    document.getElementById('plot-count-label').textContent = `已布局 ${s.tiles.filter(Boolean).length} / 36 格`;
    document.getElementById('clue-heading').textContent = `${g.terms.synergy}探索线索`;
    document.getElementById('combo-tab-heading').textContent = `${g.terms.synergy}图鉴`;

    const pGrid = document.getElementById('palette-grid');
    pGrid.textContent = '';

    g.facilities.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fac-btn${rt.brushId === f.id ? ' is-selected' : ''}`;

      const ic = document.createElement('canvas');
      ic.width = 84;
      ic.height = 84;
      const ictx = ic.getContext('2d');
      ictx.imageSmoothingEnabled = false;
      ictx.drawImage(SPR.getFacilitySprite(f.arch, f.c1, f.c2, f.c3, 0), 0, -4);

      const meta = document.createElement('div');
      meta.className = 'fac-meta';
      const st = document.createElement('strong');
      st.textContent = f.name;
      const sp = document.createElement('span');
      sp.textContent = `¥${f.cost.toLocaleString()} · 魅力+${f.appeal}`;
      meta.appendChild(st);
      meta.appendChild(sp);

      btn.appendChild(ic);
      btn.appendChild(meta);
      btn.addEventListener('click', () => {
        rt.brushId = f.id;
        rt.selIdx = null;
        syncUI();
      });
      pGrid.appendChild(btn);
    });

    const nextCb = g.combos.find((c) => !s.combosFound.includes(c.id));
    if (nextCb) {
      const fa = g.facilities.find((x) => x.id === nextCb.a);
      const fb = g.facilities.find((x) => x.id === nextCb.b);
      document.getElementById('clue-title').textContent = `待发现${g.terms.synergy}：【${nextCb.name}】`;
      document.getElementById('clue-desc').textContent = `将【${fa ? fa.name : ''}】与【${fb ? fb.name : ''}】相邻建造`;
    } else {
      document.getElementById('clue-title').textContent = `★ 已集齐本作全部 6 组黄金${g.terms.synergy}！`;
      document.getElementById('clue-desc').textContent = '全沙盘连携魅力加成满载运行中';
    }

    const miniCb = document.getElementById('build-combo-mini');
    if (miniCb) {
      miniCb.textContent = '';
      g.combos.slice(0, 5).forEach((cb) => {
        const ok = s.combosFound.includes(cb.id);
        const fa = g.facilities.find((x) => x.id === cb.a);
        const fb = g.facilities.find((x) => x.id === cb.b);
        const row = document.createElement('div');
        row.className = `k-row${ok ? ' is-gold' : ''}`;
        const info = document.createElement('div');
        info.className = 'k-row-info';
        const st = document.createElement('strong');
        st.textContent = `${ok ? '★ 已点亮' : '○ 配方'} · ${cb.name} (+${Math.round(cb.bonus * 100)}%)`;
        const sp = document.createElement('span');
        sp.textContent = `${fa ? fa.name : ''} + ${fb ? fb.name : ''}`;
        info.appendChild(st);
        info.appendChild(sp);
        row.appendChild(info);
        miniCb.appendChild(row);
      });
    }

    const cBox = document.getElementById('chronicle-list');
    if (cBox && Array.isArray(s.logs)) {
      cBox.textContent = '';
      s.logs.slice(0, 3).forEach((line) => {
        const d = document.createElement('div');
        d.className = 'chronicle-item';
        d.textContent = line;
        cBox.appendChild(d);
      });
    }

    document.getElementById('synth-title').textContent = g.synthTitle;
    document.getElementById('synth-cost').textContent = `耗 💡${14 + s.works.length * 3} · ¥${(1100 + s.works.length * 300).toLocaleString()}`;
    document.getElementById('royalty-total-label').textContent = `${g.terms.royalty} +¥${calcRoyalty(master.active)}/周`;
    const wList = document.getElementById('masterpiece-list');
    wList.textContent = '';
    if (!s.works.length) {
      const emp = document.createElement('div');
      emp.className = 'sec-sub';
      emp.textContent = '尚未推出代表作，组合上方三层要素冲击 40 分殿堂评鉴吧！';
      wList.appendChild(emp);
    } else {
      s.works.forEach((w) => {
        const row = document.createElement('div');
        row.className = `k-row${w.score >= 35 ? ' is-gold' : ''}`;
        const info = document.createElement('div');
        info.className = 'k-row-info';
        const st = document.createElement('strong');
        st.textContent = `${w.great ? '★ ' : ''}《${w.name}》`;
        const sp = document.createElement('span');
        sp.textContent = `评鉴 ${w.score}/40 分 · ${g.terms.royalty} +¥${w.royalty}/周`;
        info.appendChild(st);
        info.appendChild(sp);
        row.appendChild(info);
        wList.appendChild(row);
      });
    }

    const stList = document.getElementById('staff-roster-list');
    stList.textContent = '';
    s.staff.forEach((st) => {
      const m = g.staff.find((x) => x.id === st.id);
      if (!m) return;
      const row = document.createElement('div');
      row.className = 'k-row';
      const info = document.createElement('div');
      info.className = 'k-row-info';
      const nm = document.createElement('strong');
      nm.textContent = `${m.name} ${st.hired ? `Lv.${st.lv}` : '[待聘]'}`;
      const sk = Math.round(m.skill * (1 + (st.lv - 1) * 0.3));
      const sb = document.createElement('span');
      sb.textContent = st.hired ? `熟巧值 ${sk}` : `初始熟巧 ${m.skill} · 签约金 ¥${m.cost.toLocaleString()}`;
      info.appendChild(nm);
      info.appendChild(sb);

      const b = document.createElement('button');
      b.type = 'button';
      b.className = st.hired ? 'k-btn' : 'k-btn k-btn-gold';
      b.disabled = st.hired && st.lv >= 5;
      b.textContent = !st.hired ? `聘任 ¥${m.cost}` : (st.lv >= 5 ? '极意满级' : `特训 💡${st.lv * 6}`);
      b.addEventListener('click', () => hireOrTrain(st.id));
      row.appendChild(info);
      row.appendChild(b);
      stList.appendChild(row);
    });

    document.getElementById('combo-unlocked-label').textContent = `${s.combosFound.length} / 6 已点亮`;
    const cbList = document.getElementById('combo-compendium-list');
    cbList.textContent = '';
    g.combos.forEach((cb) => {
      const ok = s.combosFound.includes(cb.id);
      const fa = g.facilities.find((x) => x.id === cb.a);
      const fb = g.facilities.find((x) => x.id === cb.b);
      const row = document.createElement('div');
      row.className = `k-row${ok ? ' is-gold' : ''}`;
      const info = document.createElement('div');
      info.className = 'k-row-info';
      const st = document.createElement('strong');
      st.textContent = ok ? `★ ${cb.name}` : `？ 未点亮 (${fa ? fa.name : ''} + ???)`;
      const sp = document.createElement('span');
      sp.textContent = ok ? cb.desc : `线索：将【${fa ? fa.name : ''}】与【${fb ? fb.name : ''}】相邻建造`;
      info.appendChild(st);
      info.appendChild(sp);
      row.appendChild(info);
      cbList.appendChild(row);
    });

    document.getElementById('trophy-count-label').textContent = `${s.trophies.length} / 3 奖杯`;
    const trList = document.getElementById('trophy-list');
    trList.textContent = '';
    g.awards.forEach((aw) => {
      const won = s.trophies.includes(aw.id);
      const row = document.createElement('div');
      row.className = `k-row${won ? ' is-gold' : ''}`;
      const info = document.createElement('div');
      info.className = 'k-row-info';
      const st = document.createElement('strong');
      st.textContent = `${won ? '🏆 ' : ''}${aw.name}`;
      const sp = document.createElement('span');
      sp.textContent = `需${g.terms.pop} ≥${aw.reqPop} 且${g.terms.synergy} ≥${aw.reqCb} · 奖金 ¥${aw.prize.toLocaleString()}`;
      info.appendChild(st);
      info.appendChild(sp);

      const b = document.createElement('button');
      b.type = 'button';
      b.className = won ? 'k-btn' : 'k-btn k-btn-gold';
      b.disabled = won;
      b.textContent = won ? '已制霸' : '申报评鉴';
      b.addEventListener('click', () => claimAward(aw.id));
      row.appendChild(info);
      row.appendChild(b);
      trList.appendChild(row);
    });
  }

  function canvasEventToGrid(ev) {
    const rect = dispCanvas.getBoundingClientRect();
    const z = master.zoom;
    const srcW = Math.round(NATIVE_W / z);
    const srcH = Math.round(NATIVE_H / z);
    const srcX = Math.round((NATIVE_W - srcW) / 2);
    const srcY = Math.round((NATIVE_H - srcH) / 2 + (z > 1 ? 8 : 0));

    const nx = srcX + ((ev.clientX - rect.left) / rect.width) * srcW;
    const ny = srcY + ((ev.clientY - rect.top) / rect.height) * srcH;
    return isoToGrid(nx, ny);
  }

  function bindUI() {
    document.getElementById('back-hub-btn').addEventListener('click', goHub);
    document.getElementById('game-select').addEventListener('change', (e) => launchGame(e.target.value));

    document.querySelectorAll('[data-spd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        master.speed = Number(btn.dataset.spd);
        document.querySelectorAll('[data-spd]').forEach((b) => b.classList.toggle('is-active', b === btn));
        saveAll();
      });
    });

    document.getElementById('zoom-toggle-btn').addEventListener('click', () => {
      master.zoom = master.zoom > 1 ? 1 : 1.25;
      document.getElementById('zoom-toggle-btn').textContent = master.zoom > 1 ? '视角: 近景' : '视角: 全景';
      saveAll();
    });

    document.getElementById('audio-toggle-btn').addEventListener('click', () => {
      master.sound = !master.sound;
      sfx.enabled = master.sound;
      const b = document.getElementById('audio-toggle-btn');
      b.textContent = `音效: ${master.sound ? '开' : '关'}`;
      b.setAttribute('aria-pressed', String(master.sound));
      if (master.sound) sfx.coin();
      saveAll();
    });

    dispCanvas.addEventListener('pointermove', (ev) => {
      const { gx, gy } = canvasEventToGrid(ev);
      rt.hoverGx = gx;
      rt.hoverGy = gy;
    });

    dispCanvas.addEventListener('pointerleave', () => {
      rt.hoverGx = -1;
      rt.hoverGy = -1;
    });

    dispCanvas.addEventListener('click', (ev) => {
      const { gx, gy } = canvasEventToGrid(ev);
      if (gx < 0 || gx >= BUILD_SIZE || gy < 0 || gy >= BUILD_SIZE) return;
      const idx = gy * BUILD_SIZE + gx;
      const s = sv();
      if (s.tiles[idx]) {
        rt.selIdx = idx;
        sfx.blip(660, 0.045, 'triangle', 0.04);
        syncTileBar();
      } else if (rt.brushId) {
        placeFacility(gx, gy, rt.brushId);
      }
    });

    const tabs = Array.from(document.querySelectorAll('.k-tab'));
    const activate = (el) => {
      tabs.forEach((t) => {
        const on = t === el;
        t.setAttribute('aria-selected', String(on));
        const p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activate(t));
      t.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          ev.preventDefault();
          const nxt = tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          nxt.focus();
          activate(nxt);
        }
      });
    });

    ['slot-base', 'slot-core', 'slot-top'].forEach((id) => {
      document.getElementById(id).addEventListener('change', updateSynthPreview);
    });
    document.getElementById('start-synth-btn').addEventListener('click', startSynthesis);
    document.getElementById('quick-demo-btn').addEventListener('click', autoDemoCombo);
    document.getElementById('quick-burst-btn').addEventListener('click', activateBurst);
    document.getElementById('drawer-burst-btn').addEventListener('click', activateBurst);
    document.getElementById('close-rev-btn').addEventListener('click', () => {
      document.getElementById('review-dialog').close();
    });

    document.getElementById('export-btn').addEventListener('click', () => {
      saveAll();
      const blob = new Blob([JSON.stringify(master, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = 'kairo-6in1-anthology-save.json';
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 300000);
      toast('已导出六合一典藏集存档 (.json)');
    });

    const impIn = document.getElementById('import-input');
    document.getElementById('import-btn').addEventListener('click', () => impIn.click());
    impIn.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const d = JSON.parse(String(r.result));
          if (!d || !d.saves) throw new Error('bad');
          localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
          loadAll();
          launchGame(master.active);
          toast('存档载入成功！');
        } catch (_e) {
          sfx.warn();
          toast('存档文件格式无效');
        }
      };
      r.readAsText(f);
      impIn.value = '';
    });

    const rstBtn = document.getElementById('reset-game-btn');
    rstBtn.addEventListener('click', () => {
      if (!rt.resetConfirm) {
        rt.resetConfirm = true;
        rstBtn.textContent = '再次点击确认重置';
        setTimeout(() => {
          rt.resetConfirm = false;
          rstBtn.textContent = '重置当前作品';
        }, 3800);
        return;
      }
      rt.resetConfirm = false;
      rstBtn.textContent = '重置当前作品';
      master.saves[master.active] = makeGameSave(master.active);
      launchGame(master.active);
      toast('已重置当前经营沙盘至第 1 年春季');
    });

    window.addEventListener('touchstart', () => sfx.ensure(), { once: true, passive: true });
    window.addEventListener('pagehide', () => saveAll());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveAll();
    });
  }

  let prevNow = performance.now();
  let hudTick = 0;

  function mainLoop(now) {
    const dt = Math.min(0.2, (now - prevNow) / 1000);
    prevNow = now;

    if (!document.hidden) {
      if (rt.view === 'hub') {
        renderHubPreviews(now);
      } else {
        stepWorld(dt);
        renderIsometricScene(now);
        hudTick += dt;
        if (hudTick >= 0.3) {
          hudTick = 0;
          syncHudFast();
        }
      }
    }
    requestAnimationFrame(mainLoop);
  }

  loadAll();
  sfx.enabled = master.sound;
  document.getElementById('audio-toggle-btn').textContent = `音效: ${master.sound ? '开' : '关'}`;
  document.getElementById('zoom-toggle-btn').textContent = master.zoom > 1 ? '视角: 近景' : '视角: 全景';
  document.querySelectorAll('[data-spd]').forEach((b) => {
    b.classList.toggle('is-active', Number(b.dataset.spd) === master.speed);
  });
  bindUI();
  renderHub();

  const qGame = new URLSearchParams(location.search).get('game');
  if (qGame && GAMES[qGame]) launchGame(qGame);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  requestAnimationFrame(mainLoop);
})();
