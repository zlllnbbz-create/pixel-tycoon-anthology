/* ============================================================================
   VOLUMETRIC 3D DIORAMA TYCOON ANTHOLOGY CONTROLLER (app.js v4 3D)
   Connects 6 Kairosoft-inspired simulation worlds to DioramaEngine (Three.js +
   47 Kenney CC0 .glb models + Skeletal Character Animation + 2.5D Pixel Filter)
   ============================================================================ */
(function () {
  'use strict';

  const GAMES = window.KAIRO_GAMES;
  const { gridToWorld, BUILD_SIZE } = window.DIORAMA_GRID;
  const STORAGE_KEY = 'kairo_3d_diorama_anthology_v4';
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
    { name: '春', icon: '🌸' },
    { name: '夏', icon: '🌻' },
    { name: '秋', icon: '🍁' },
    { name: '冬', icon: '❄️' }
  ];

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
      version: 5,
      active: 'onsen',
      speed: 1,
      zoom: 1.0,
      pixelMode: false,
      sound: true,
      saves
    };
  }

  let master = makeMasterSave();
  let engine = null;

  const rt = {
    view: 'hub',
    brushId: 'f1',
    selIdx: null,
    hoverGx: -1,
    hoverGy: -1,
    workers: [],
    guests: [],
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
      master.zoom = p.zoom === 1.28 ? 1.28 : 1.0;
      master.pixelMode = Boolean(p.pixelMode);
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
      // Ignore quota limit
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

  function addFloaterGrid(gx, gy, text, bg = '#fff7cc', fg = '#3b210d', wy = 1.15) {
    const wp = gridToWorld(gx, gy);
    if (rt.floaters.length > 24) rt.floaters.shift();
    rt.floaters.push({ wx: wp.x, wy, wz: wp.z, text, bg, fg, life: 1.4 });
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
                  addFloaterGrid((x + nx) / 2, (y + ny) / 2, `连携UP! ${cb.name}`, '#fff3b0', '#7a3b00', 1.4);
                  if (engine) engine.spawnBurstFX((x + nx) / 2, (y + ny) / 2, '#ffca38');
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

  function sync3DScene() {
    if (!engine || !engine.ready || rt.view !== 'game') return;
    const g = cfg();
    const s = sv();
    const { mults } = evaluateCombos(master.active, false);
    engine.syncFacilities(g, s.tiles, mults, rt.selIdx);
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
    addFloaterGrid(gx, gy, `落成! ${f.name}`, '#e5f7e0', '#195e17');
    if (engine) engine.spawnBurstFX(gx, gy, '#4ec244');
    pushLog(`🔨 3D 设施【${f.name}】落成，${g.terms.pop}与魅力同步提升！`);
    evaluateCombos(master.active, true);
    sync3DScene();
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
    const gx = idx % BUILD_SIZE;
    const gy = Math.floor(idx / BUILD_SIZE);
    addFloaterGrid(gx, gy, `Lv.${t.lv} 强化!`, '#fff3b0', '#6e3800');
    if (engine) engine.spawnBurstFX(gx, gy, '#ffca38');
    pushLog(`⬆️ 【${f.name}】强化升至 Lv.${t.lv}，${g.terms.fee}大幅增长！`);
    sync3DScene();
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
    sync3DScene();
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
          sync3DScene();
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

    if (engine && engine.ready) {
      engine.renderSynthesisPreview(cvs, g.id, i1, i2, i3);
    }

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
      pushLog(`🌟 招牌成员【${m.name}】正式入驻 3D 微缩场景！`);
      toast(`招牌成员【${m.name}】正式入驻！`);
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
    rt.workers.forEach((w) => {
      w.emote = '🔥';
      w.emoteTimer = 3.5;
      if (w.rig) w.rig.play('emote-yes');
    });
    if (engine) engine.spawnBurstFX(2.5, 2.5, '#ef5b46');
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
    saveAll();
  }

  /* ==========================================================================
     3D SKELETAL CHARACTER ACTORS (STAFF & VISITORS)
     ========================================================================== */
  function clearAllActors() {
    if (engine && engine.actorGroup) {
      while (engine.actorGroup.children.length > 0) {
        engine.actorGroup.remove(engine.actorGroup.children[0]);
      }
    }
    rt.workers = [];
    rt.guests = [];
  }

  function rebuildWorkerActors() {
    if (!engine || !engine.ready) return;
    rt.workers.forEach((w) => {
      if (w.rig && w.rig.root) engine.actorGroup.remove(w.rig.root);
    });
    rt.workers = [];

    const g = cfg();
    const s = sv();
    const models = ['char_staff', 'char_female', 'char_male', 'char_vip'];
    s.staff.forEach((st, idx) => {
      if (!st.hired) return;
      const m = g.staff.find((x) => x.id === st.id);
      const rig = engine.spawnCharacter(models[idx % models.length], m ? m.shirt : '#ffca38', true);
      const gx = 1.2 + (idx % 3) * 1.3;
      const gy = 1.8 + (idx % 2) * 1.2;
      const wp = gridToWorld(gx, gy);
      rig.root.position.set(wp.x, 0.05, wp.z);
      engine.actorGroup.add(rig.root);

      rt.workers.push({
        rig,
        gx,
        gy,
        tx: 2.2,
        ty: 2.2,
        wait: 0.4,
        emote: null,
        emoteTimer: 0
      });
    });
  }

  function spawnGuest() {
    if (!engine || !engine.ready) return;
    const g = cfg();
    const s = sv();
    const built = [];
    s.tiles.forEach((t, idx) => { if (t) built.push(idx); });
    if (!built.length) return;

    const targetIdx = built[Math.floor(Math.random() * built.length)];
    const destGx = targetIdx % BUILD_SIZE;
    const destGy = Math.floor(targetIdx / BUILD_SIZE);
    const charModels = ['char_male', 'char_female', 'char_vip'];
    const pickKey = charModels[Math.floor(Math.random() * charModels.length)];
    const colors = ['#38a1eb', '#ef5b46', '#4ec244', '#9b6be0'];
    const rig = engine.spawnCharacter(pickKey, colors[Math.floor(Math.random() * colors.length)], false);

    const startGx = g.id === 'pirate' ? 0.2 : (Math.random() < 0.5 ? -0.8 : 5.8);
    const startGy = g.id === 'pirate' ? 5.2 : 6.35;
    const wp = gridToWorld(startGx, startGy);
    rig.root.position.set(wp.x, g.id === 'pirate' ? 0.05 : -0.02, wp.z);
    rig.play('walk');
    engine.actorGroup.add(rig.root);

    rt.guests.push({
      rig,
      gx: startGx,
      gy: startGy,
      phase: 'to_gate',
      tx: 2.5,
      ty: g.id === 'pirate' ? 5.1 : 5.5,
      destGx,
      destGy,
      targetIdx,
      stay: 1.4,
      emote: null,
      emoteTimer: 0
    });
  }

  function moveActor3D(actor, spd, dt) {
    const dx = actor.tx - actor.gx;
    const dy = actor.ty - actor.gy;
    const d = Math.hypot(dx, dy);
    if (d >= 0.12) {
      actor.gx += (dx / d) * spd * dt;
      actor.gy += (dy / d) * spd * dt;
      if (actor.rig) {
        const wp = gridToWorld(actor.gx, actor.gy);
        actor.rig.root.position.x = wp.x;
        actor.rig.root.position.z = wp.z;
        actor.rig.root.position.y = actor.gy > 5.6 && cfg().id !== 'pirate' ? -0.02 : 0.05;
        actor.rig.root.rotation.y = Math.atan2(dx, dy);
        actor.rig.play(spd > 2.1 ? 'sprint' : 'walk');
      }
      return false;
    }
    return true;
  }

  function stepWorld(rawDt) {
    if (rt.view !== 'game') return;
    const animDt = prefersReducedMotion.matches ? 0 : rawDt;
    rt.workers.forEach((w) => { if (w.rig && w.rig.mixer) w.rig.mixer.update(animDt); });
    rt.guests.forEach((v) => { if (v.rig && v.rig.mixer) v.rig.mixer.update(animDt); });

    if (master.speed === 0) return;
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
      pushLog(g.quotes[Math.floor(Math.random() * g.quotes.length)]);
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
        addFloaterGrid(2.5, 0.6, `${g.terms.royalty} +¥${roy}`, '#e5f7e0', '#165e14');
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
          pickW.emote = '💡';
          pickW.emoteTimer = 1.6;
        }
      }
      if (s.synthJob.prog >= 100) completeSynthesis();
    }

    const pop = calcPopularity(master.active);
    const feverBoost = s.feverTimer > 0 ? 0.38 : 1.0;
    const interval = Math.max(0.35, (2.25 - pop / 285) * feverBoost);
    rt.spawnAcc += dt;
    if (rt.spawnAcc >= interval && rt.guests.length < 18) {
      rt.spawnAcc = 0;
      spawnGuest();
    }

    const builtCells = [];
    s.tiles.forEach((t, i) => {
      if (t) builtCells.push([i % BUILD_SIZE, Math.floor(i / BUILD_SIZE)]);
    });

    rt.workers.forEach((w) => {
      if (w.emoteTimer > 0) {
        w.emoteTimer = Math.max(0, w.emoteTimer - dt);
        if (w.emoteTimer === 0) w.emote = null;
      }
      const arrived = moveActor3D(w, s.burstTimer > 0 ? 2.3 : 1.4, dt);
      if (arrived) {
        if (w.rig) w.rig.play(s.burstTimer > 0 ? 'emote-yes' : 'interact-right');
        w.wait -= dt;
        if (w.wait <= 0) {
          w.wait = 1.5 + Math.random() * 1.4;
          if (builtCells.length) {
            const [bx, by] = builtCells[Math.floor(Math.random() * builtCells.length)];
            w.tx = bx + 0.36;
            w.ty = by + 0.36;
          }
          if (s.burstTimer > 0 || Math.random() < 0.34) {
            s.res += 1;
            w.emote = s.burstTimer > 0 ? '🔥' : '💡';
            w.emoteTimer = 1.3;
          }
        }
      }
    });

    const { mults } = evaluateCombos(master.active, false);
    for (let i = rt.guests.length - 1; i >= 0; i--) {
      const v = rt.guests[i];
      if (v.emoteTimer > 0) {
        v.emoteTimer = Math.max(0, v.emoteTimer - dt);
        if (v.emoteTimer === 0) v.emote = null;
      }
      const arrived = moveActor3D(v, s.feverTimer > 0 ? 2.35 : 1.65, dt);
      if (!arrived) continue;

      if (v.phase === 'to_gate') {
        v.phase = 'to_fac';
        v.tx = v.destGx + 0.34;
        v.ty = v.destGy + 0.38;
      } else if (v.phase === 'to_fac') {
        if (v.rig) v.rig.play('emote-yes');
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
              v.emote = '❤️';
              v.emoteTimer = 1.7;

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
              addFloaterGrid(v.gx, v.gy, `+¥${earn}`, '#fff4bd', '#7c3f00');
            }
          }
          if (g.hasDeckBoss && rt.boss.active) {
            v.phase = 'boss_raid';
            v.tx = 5.15;
            v.ty = 2.7;
            v.stay = 0.8;
          } else {
            v.phase = 'to_exit';
            v.tx = 2.5;
            v.ty = g.id === 'pirate' ? 5.2 : 5.6;
          }
        }
      } else if (v.phase === 'boss_raid') {
        if (v.rig) {
          v.rig.root.rotation.y = Math.PI / 2;
          v.rig.play('attack-melee-right');
        }
        v.stay -= dt;
        if (v.stay <= 0) {
          if (rt.boss.active) {
            const dmg = 145 + s.combosFound.length * 38;
            rt.boss.hp = Math.max(0, rt.boss.hp - dmg);
            if (engine) engine.spawnBurstFX(5.4, 2.7, '#ff9924');
            rt.floaters.push({ wx: 5.2, wy: 1.55, wz: 0.4, text: `炮击 -${dmg}!`, bg: '#ffe0dc', fg: '#b82518', life: 1.2 });
            if (rt.boss.hp <= 0) {
              rt.boss.active = false;
              rt.boss.respawn = 8;
              const bounty = 820 + s.year * 160;
              s.cash += bounty;
              s.res += 4;
              sfx.combo();
              pushLog(`⚔️ 舰队齐射重创幽灵海怪船，夺得秘宝赏金 +¥${bounty}！`);
              rt.floaters.push({ wx: 5.2, wy: 1.85, wz: 0.4, text: `讨伐成功 +¥${bounty}`, bg: '#fff3b0', fg: '#7a3b00', life: 1.6 });
            }
          }
          v.phase = 'to_exit';
          v.tx = 2.5;
          v.ty = 5.2;
        }
      } else if (v.phase === 'to_exit') {
        v.phase = 'leave';
        v.tx = g.id === 'pirate' ? 0.2 : (Math.random() < 0.5 ? -1.0 : 6.0);
        v.ty = g.id === 'pirate' ? 5.2 : 6.4;
      } else {
        if (v.rig && v.rig.root && engine) engine.actorGroup.remove(v.rig.root);
        rt.guests.splice(i, 1);
      }
    }

    for (let i = rt.floaters.length - 1; i >= 0; i--) {
      rt.floaters[i].wy += 0.45 * rawDt;
      rt.floaters[i].life -= rawDt;
      if (rt.floaters[i].life <= 0) rt.floaters.splice(i, 1);
    }
  }

  /* ==========================================================================
     HUB & UI SYNCHRONIZATION
     ========================================================================== */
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
      btn.textContent = s.played ? '继续经营' : '进入 3D 沙盘';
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

    if (engine && engine.ready) {
      engine.renderHubBanners(GAMES, master.saves, rt.hubCanvases);
    }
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
    rt.floaters = [];
    rt.boss = { active: true, hp: 650, maxHp: 650, respawn: 0 };

    clearAllActors();
    if (engine && engine.ready) {
      engine.resize();
      engine.buildThemeWorld(GAMES[gameId]);
      rebuildWorkerActors();
      sync3DScene();
      spawnGuest();
      spawnGuest();
    }

    evaluateCombos(gameId, false);
    initSynthSlots();
    syncUI();
    sfx.place();
    saveAll();
  }

  function goHub() {
    clearAllActors();
    rt.view = 'hub';
    document.body.dataset.view = 'hub';
    document.getElementById('top-brand-title').textContent = '3D立体微缩模拟经营典藏集';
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
        ? `已触发${g.terms.synergy}：${namesAt[rt.selIdx].join('、')} · 累计接待 ${tObj.visits} 次`
        : `周围尚无契合设施 · 累计接待 ${tObj.visits} 次`;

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
        sub.textContent = `在上方 3D 微缩沙盘移动预览（按 Q/E 或右上角按钮可 360° 旋转剖面视角），靠近契合设施自动亮起「${g.terms.synergy}预兆」`;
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
      ic.width = 96;
      ic.height = 96;
      if (engine && engine.ready) {
        engine.renderFacilityIcon(ic, f);
      }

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
        sync3DScene();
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

    const toggleZoom = () => {
      master.zoom = master.zoom > 1.05 ? 1.0 : 1.28;
      if (engine) engine.setZoom(master.zoom);
      document.getElementById('zoom-toggle-btn').textContent = master.zoom > 1.05 ? '视角: 近景' : '视角: 全景';
      saveAll();
    };
    document.getElementById('zoom-toggle-btn').addEventListener('click', toggleZoom);

    document.getElementById('cam-rotate-btn').addEventListener('click', () => {
      if (engine) engine.rotateCamera(1);
      sfx.blip(520, 0.04, 'triangle', 0.04);
    });

    const pxBtn = document.getElementById('pixel-shader-btn');
    const syncPxBtn = () => {
      pxBtn.textContent = master.pixelMode ? '👾 2.5D像素' : '✨ 3D微缩';
      pxBtn.classList.toggle('is-active', master.pixelMode);
    };
    syncPxBtn();
    pxBtn.addEventListener('click', () => {
      master.pixelMode = !master.pixelMode;
      if (engine) engine.setPixelMode(master.pixelMode);
      syncPxBtn();
      saveAll();
    });

    window.addEventListener('keydown', (ev) => {
      if (rt.view !== 'game') return;
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (ev.key === 'q' || ev.key === 'Q') {
        if (engine) engine.rotateCamera(-1);
      } else if (ev.key === 'e' || ev.key === 'E') {
        if (engine) engine.rotateCamera(1);
      }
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

    const webglCvs = document.getElementById('webgl-stage');
    webglCvs.addEventListener('pointermove', (ev) => {
      if (!engine || rt.view !== 'game') return;
      const { gx, gy } = engine.clientToGrid(ev.clientX, ev.clientY);
      rt.hoverGx = gx;
      rt.hoverGy = gy;
    });

    webglCvs.addEventListener('pointerleave', () => {
      rt.hoverGx = -1;
      rt.hoverGy = -1;
    });

    webglCvs.addEventListener('click', (ev) => {
      if (!engine || rt.view !== 'game') return;
      const { gx, gy } = engine.clientToGrid(ev.clientX, ev.clientY);
      if (gx < 0 || gx >= BUILD_SIZE || gy < 0 || gy >= BUILD_SIZE) return;
      const idx = gy * BUILD_SIZE + gx;
      const s = sv();
      if (s.tiles[idx]) {
        rt.selIdx = idx;
        sfx.blip(660, 0.045, 'triangle', 0.04);
        sync3DScene();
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
      if (el.id === 'ktab-synth') updateSynthPreview();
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
      a.download = 'kairo-3d-anthology-save.json';
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 300000);
      toast('已导出六合一 3D 典藏集存档 (.json)');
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
    const dt = Math.min(0.05, (now - prevNow) / 1000);
    prevNow = now;

    if (!document.hidden && rt.view === 'game' && engine && engine.ready) {
      stepWorld(dt);
      const g = cfg();
      const s = sv();
      const { pairs } = evaluateCombos(master.active, false);
      const occupied = (rt.hoverGx >= 0 && rt.hoverGx < 6 && rt.hoverGy >= 0 && rt.hoverGy < 6)
        ? Boolean(s.tiles[rt.hoverGy * 6 + rt.hoverGx])
        : true;
      engine.updateHoverGhost(g, rt.hoverGx, rt.hoverGy, rt.brushId, occupied);

      const emotes = [];
      rt.workers.forEach((w) => {
        if (w.emote) {
          const wp = gridToWorld(w.gx, w.gy);
          emotes.push({ wx: wp.x, wz: wp.z, icon: w.emote });
        }
      });
      rt.guests.forEach((v) => {
        if (v.emote) {
          const wp = gridToWorld(v.gx, v.gy);
          emotes.push({ wx: wp.x, wz: wp.z, icon: v.emote });
        }
      });

      engine.renderFrame(dt, now / 1000, {
        pairs,
        hoverGx: rt.hoverGx,
        hoverGy: rt.hoverGy,
        hoverHits: previewHoverSynergies(rt.hoverGx, rt.hoverGy, rt.brushId),
        synergyTerm: g.terms.synergy,
        hasBoss: Boolean(g.hasDeckBoss),
        boss: rt.boss,
        emotes,
        floaters: rt.floaters
      });

      hudTick += dt;
      if (hudTick >= 0.3) {
        hudTick = 0;
        syncHudFast();
      }
    }
    requestAnimationFrame(mainLoop);
  }

  async function boot() {
    loadAll();
    sfx.enabled = master.sound;
    document.getElementById('audio-toggle-btn').textContent = `音效: ${master.sound ? '开' : '关'}`;
    document.getElementById('zoom-toggle-btn').textContent = master.zoom > 1.05 ? '视角: 近景' : '视角: 全景';
    document.querySelectorAll('[data-spd]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.spd) === master.speed);
    });

    bindUI();
    renderHub();

    engine = new window.DioramaEngine();
    await engine.initModels();
    engine.setPixelMode(master.pixelMode);
    engine.setZoom(master.zoom);

    const qGame = new URLSearchParams(location.search).get('game');
    if (qGame && GAMES[qGame]) {
      launchGame(qGame);
    } else {
      engine.renderHubBanners(GAMES, master.saves, rt.hubCanvases);
    }

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    requestAnimationFrame(mainLoop);
  }

  boot();
})();
