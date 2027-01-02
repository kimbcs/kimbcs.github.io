/* 화투 고스톱 규칙 엔진
 * 2인 맞고 (손패 10·바닥 8·더미 20), 3인 고스톱 (7·6·21), 4인 고스톱 (10·8·더미 없음)
 * 점수: 광 3광3(비광 포함 2)·4광4·5광15, 열끗 5장부터 1점+1장당1 +고도리5,
 *       띠 5장부터 1점+1장당1 +홍단/청단/초단 각3, 피 10장부터 1점+1장당1 (쌍피=2장)
 */
(function (global) {
  'use strict';

  const MONTH_NAMES = { 1:'송학', 2:'매조', 3:'벚꽃', 4:'흑싸리', 5:'난초', 6:'모란', 7:'홍싸리', 8:'공산', 9:'국화', 10:'단풍', 11:'오동', 12:'비' };
  const KIND_NAMES = { gwang:'광', yeolkkeut:'열끗', tti:'띠', pi:'피' };
  const SHAPE = {
    1:{g:1,r:1,p:2}, 2:{y:1,r:1,p:2}, 3:{g:1,r:1,p:2}, 4:{y:1,r:1,p:2}, 5:{y:1,r:1,p:2}, 6:{y:1,r:1,p:2},
    7:{y:1,r:1,p:2}, 8:{g:1,y:1,p:2}, 9:{y:1,r:1,p:2}, 10:{y:1,r:1,p:2}, 11:{g:1,p:2,sp:1}, 12:{g:1,y:1,r:1,sp:1}
  };
  const DECK = (function () {
    const d = [];
    for (let m = 1; m <= 12; m++) {
      const s = SHAPE[m];
      if (s.g) d.push(m + 'g');
      if (s.y) d.push(m + 'y');
      if (s.r) d.push(m + 'r');
      for (let i = 1; i <= (s.p || 0); i++) d.push(m + 'p' + i);
      if (s.sp) d.push(m + 'sp');
    }
    return d;
  })();

  const INFO = {};
  function cardInfo(id) {
    let ci = INFO[id];
    if (ci) return ci;
    const m = parseInt(id, 10);
    const t = String(id).replace(/^\d+/, '');
    let kind, pi = 0, dan = null;
    if (t === 'g') kind = 'gwang';
    else if (t === 'y') kind = 'yeolkkeut';
    else if (t === 'r') kind = 'tti';
    else if (t === 'sp') { kind = 'pi'; pi = 2; }
    else { kind = 'pi'; pi = 1; }
    if (t === 'r') {
      if (m <= 3) dan = '홍단';
      else if (m === 4 || m === 5 || m === 7) dan = '초단';
      else if (m === 6 || m === 9 || m === 10) dan = '청단';
    }
    ci = {
      id: id, m: m, t: t, monthName: MONTH_NAMES[m], kind: kind, kindName: t === 'sp' ? '쌍피' : KIND_NAMES[kind],
      pi: pi, gwang: kind === 'gwang', yeolkkeut: kind === 'yeolkkeut', tti: kind === 'tti',
      godori: kind === 'yeolkkeut' && (m === 2 || m === 4 || m === 8),
      dan: dan, biGwang: id === '12g', ssang: t === 'sp'
    };
    INFO[id] = ci;
    return ci;
  }
  function cardLabel(id) {
    const ci = cardInfo(id);
    return ci.m + '월 ' + ci.kindName;
  }

  /* ---------- 점수 계산 ---------- */
  /* 9월 국화 술잔(9y)은 열끗으로도, 쌍피(피 2장)로도 셀 수 있다 → 점수가 높은 쪽을 쓴다 */
  const NINTH_PI = { id: '9y', m: 9, t: 'y', monthName: '국화', kind: 'pi', kindName: '쌍피', pi: 2, ssang: true };
  function scoreCore(cards, ninthAsPi) {
    const g = [], y = [], t = [], p = [];
    for (const c of cards) {
      const ci = cardInfo(c);
      if (ninthAsPi && c === '9y') { p.push(NINTH_PI); continue; }
      if (ci.gwang) g.push(ci); else if (ci.yeolkkeut) y.push(ci); else if (ci.tti) t.push(ci); else p.push(ci);
    }
    const gwangCount = g.length;
    const hasBi = g.some(x => x.biGwang);
    let gwangPts = 0;
    if (gwangCount >= 5) gwangPts = 15;
    else if (gwangCount === 4) gwangPts = 4;
    else if (gwangCount === 3) gwangPts = hasBi ? 2 : 3;

    const godori = y.some(x => x.m === 2) && y.some(x => x.m === 4) && y.some(x => x.m === 8);
    const yeolPts = y.length >= 5 ? y.length - 4 : 0;
    const yeolTotal = yeolPts + (godori ? 5 : 0);

    const ttiPts = t.length >= 5 ? t.length - 4 : 0;
    const hasHong = [1, 2, 3].every(m => t.some(x => x.m === m));
    const hasCheong = [6, 9, 10].every(m => t.some(x => x.m === m));
    const hasCho = [4, 5, 7].every(m => t.some(x => x.m === m));
    const danPts = (hasHong ? 3 : 0) + (hasCheong ? 3 : 0) + (hasCho ? 3 : 0);
    const ttiTotal = ttiPts + danPts;

    const piCount = p.reduce((a, x) => a + x.pi, 0);
    const piPts = piCount >= 10 ? piCount - 9 : 0;

    const base = gwangPts + yeolTotal + ttiTotal + piPts;
    const breakdown = [];
    if (ninthAsPi) breakdown.push({ label: '국화 술잔 → 쌍피', pts: 0 });
    if (gwangPts) breakdown.push({ label: gwangCount >= 5 ? '오광' : (gwangCount + '광' + (hasBi && gwangCount === 3 ? '(비광)' : '')), pts: gwangPts });
    if (yeolPts) breakdown.push({ label: '열끗 ' + y.length + '장', pts: yeolPts });
    if (godori) breakdown.push({ label: '고도리', pts: 5 });
    if (ttiPts) breakdown.push({ label: '띠 ' + t.length + '장', pts: ttiPts });
    if (hasHong) breakdown.push({ label: '홍단', pts: 3 });
    if (hasCheong) breakdown.push({ label: '청단', pts: 3 });
    if (hasCho) breakdown.push({ label: '초단', pts: 3 });
    if (piPts) breakdown.push({ label: '피 ' + piCount + '장', pts: piPts });

    return {
      gwangCount: gwangCount, gwangPts: gwangPts, hasBi: hasBi,
      yeolCount: y.length, yeolPts: yeolPts, godori: godori, yeolTotal: yeolTotal,
      ttiCount: t.length, ttiPts: ttiPts, hasHong: hasHong, hasCheong: hasCheong, hasCho: hasCho, danPts: danPts, ttiTotal: ttiTotal,
      piCount: piCount, piPts: piPts, base: base, breakdown: breakdown,
      counts: { gwang: gwangCount, yeol: y.length, tti: t.length, pi: piCount }
    };
  }

  function score(cards) {
    const hasNinth = cards.indexOf('9y') >= 0;
    if (!hasNinth) return scoreCore(cards, false);
    const asYeol = scoreCore(cards, false);
    const asPi = scoreCore(cards, true);
    if (asPi.base > asYeol.base) return asPi;
    if (asYeol.base > asPi.base) return asYeol;
    /* 점수가 같으면 열끗 7장(멍따)이 되는 쪽을 고른다 */
    if (asYeol.yeolCount >= 7 && asPi.yeolCount < 7) return asYeol;
    if (asPi.yeolCount >= 7 && asYeol.yeolCount < 7) return asPi;
    return asYeol;
  }

  /* ---------- 섞기·나누기 ---------- */
  let rng = Math.random;
  function setRng(f) { rng = f || Math.random; }
  function shuffle(a) {
    const arr = a.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function monthHas4(ids) {
    const c = {};
    for (const id of ids) { const m = cardInfo(id).m; c[m] = (c[m] || 0) + 1; if (c[m] >= 4) return true; }
    return false;
  }
  function groupFloor(cards) {
    const piles = [];
    for (const id of cards) {
      const m = cardInfo(id).m;
      let p = null;
      for (const x of piles) if (x.m === m) { p = x; break; }
      if (!p) { p = { m: m, cards: [], beok: null }; piles.push(p); }
      p.cards.push(id);
    }
    return piles;
  }
  function dealRound(s) {
    const n = s.n;
    const handN = n === 3 ? 7 : 10;
    const floorN = n === 3 ? 6 : 8;
    let deck, hands, floorCards, tries = 0, bad;
    do {
      deck = shuffle(DECK);
      hands = [];
      let idx = 0;
      for (let i = 0; i < n; i++) { hands.push(deck.slice(idx, idx + handN)); idx += handN; }
      floorCards = deck.slice(idx, idx + floorN); idx += floorN;
      deck = deck.slice(idx);
      tries++;
      bad = hands.some(h => monthHas4(h)) || monthHas4(floorCards);
    } while (bad && tries < 300);
    s.deck = deck;                 // 위에서부터(배열 끝에서) 한 장씩 뒤집는다
    s.hands = hands;
    s.floor = groupFloor(floorCards);
    s.cap = [];
    for (let i = 0; i < n; i++) s.cap.push([]);
    s.turn = s.leader;
    s.phase = 'play';
    s.pendingGo = null;
    s.goCount = []; s.goAt = []; s.went = []; s.bombCount = [];
    for (let i = 0; i < n; i++) { s.goCount.push(0); s.goAt.push(0); s.went.push(false); s.bombCount.push(0); }
    s.events = [];
    s.lastMove = null;
    s.result = null;
  }

  function newGame(opts) {
    opts = opts || {};
    const players = (opts.players || [{ id: 'me', name: '나' }, { id: 'cpu', name: '컴퓨터', cpu: true }]).map(p => ({
      id: String(p.id), name: String(p.name || '손님'), cpu: !!p.cpu, diff: p.diff === 'easy' ? 'easy' : 'normal'
    }));
    const n = players.length;
    if (n < 2 || n > 4) throw new Error('2~4명만 칠 수 있습니다.');
    const s = {
      t: 'hwatu-v1', n: n, mode: n === 2 ? 'matgo' : 'gostop',
      threshold: opts.threshold || (n === 2 ? 7 : 3),
      piParkLimit: n === 2 ? 7 : 5,
      players: players,
      totals: players.map(() => 0),
      roundNo: 1, naqariMult: 1, naqariStreak: 0,
      leader: (opts.leader != null ? opts.leader : Math.floor(rng() * n)),
      turnSeq: 0
    };
    dealRound(s);
    return s;
  }

  function clone(s) { return JSON.parse(JSON.stringify(s)); }

  function findPile(s, m) { for (const x of s.floor) if (x.m === m) return x; return null; }
  function removePile(s, pile) { const i = s.floor.indexOf(pile); if (i >= 0) s.floor.splice(i, 1); }
  function addCap(s, p, ids) { for (const id of ids) s.cap[p].push(id); }
  function allHandsEmpty(s) { for (const h of s.hands) if (h.length > 0) return false; return true; }
  function nextWithCards(s, p) {
    let nt = p;
    for (let i = 0; i < s.n; i++) {
      nt = (nt + 1) % s.n;
      if (s.hands[nt].length > 0) return nt;
    }
    return p;
  }
  function pname(s, p) { return s.players[p].name; }

  /* 상대 피 한 장 빼앗기 (일반 피 먼저, 없으면 쌍피) */
  function stealOne(s, from, to) {
    const list = s.cap[from];
    let idx = -1;
    for (let i = 0; i < list.length; i++) { const ci = cardInfo(list[i]); if (ci.kind === 'pi' && ci.pi === 1) { idx = i; break; } }
    if (idx < 0) for (let i = 0; i < list.length; i++) { if (cardInfo(list[i]).kind === 'pi') { idx = i; break; } }
    if (idx < 0) return false;
    const id = list.splice(idx, 1)[0];
    s.cap[to].push(id);
    return true;
  }
  function stealFromOpponents(s, p, n) {
    let any = false;
    for (let i = 0; i < s.n; i++) {
      if (i === p) continue;
      for (let k = 0; k < n; k++) if (stealOne(s, i, p)) any = true;
    }
    return any;
  }
  function beokReward(s, p, beok, mn, ev) {
    if (beok.owner === p) {
      stealFromOpponents(s, p, 2);
      ev.push(mn + '월 내가 뻑 낸 패를 먹었습니다! 상대 피 두 장씩 (자뻑)');
    } else {
      stealFromOpponents(s, p, 1);
      ev.push(mn + '월 상대의 뻑을 먹었습니다! 상대(뻑 낸 사람) 피 한 장씩');
    }
  }

  /* ---------- 내 차례에 낼 수 있는 것 ---------- */
  function legalActions(s) {
    if (s.phase !== 'play') return { cards: [], bombs: [], pick: null };
    const p = s.turn, hand = s.hands[p];
    const count = {};
    for (const id of hand) { const m = cardInfo(id).m; count[m] = (count[m] || 0) + 1; }
    const bombs = [];
    for (const k in count) {
      if (count[k] === 3) {
        const m = Number(k);
        const pile = findPile(s, m);
        if (pile && pile.cards.length === 1) bombs.push(m);
      }
    }
    return { cards: hand.slice(), bombs: bombs };
  }
  function pickOptions(s, cardId) {
    const m = cardInfo(cardId).m;
    const pile = findPile(s, m);
    if (pile && pile.cards.length === 2) return pile.cards.slice();
    return null;
  }

  /* ---------- 뒤집은 패 처리 ---------- */
  function resolveDraw(s, p, d, ctx, last, ev) {
    const ci = cardInfo(d), m = ci.m, mn = MONTH_NAMES[m];
    const pile = findPile(s, m);
    const k = pile ? pile.cards.length : 0;
    // 쪽: 바닥에 없던 달을 냈는데 뒤집은 패가 같은 달
    if (ctx && ctx.placed && k === 1 && pile.cards[0] === ctx.played) {
      addCap(s, p, [ctx.played, d]); removePile(s, pile);
      ev.push(mn + '월 쪽! ' + cardLabel(ctx.played) + '·' + cardLabel(d) + '을 가져오고 상대 피를 한 장씩');
      if (!last) stealFromOpponents(s, p, 1);
      return true;
    }
    // 따닥: 바닥 두 장 중 하나를 먹은 뒤 뒤집은 패까지 같은 달
    if (ctx && ctx.matchedFrom === 2 && k === 1) {
      addCap(s, p, [pile.cards[0], d]); removePile(s, pile);
      ev.push(mn + '월 따닥! 네 장을 다 가져오고 상대 피를 한 장씩');
      if (!last) stealFromOpponents(s, p, 1);
      return true;
    }
    if (k === 0) { s.floor.push({ m: m, cards: [d], beok: null }); return false; }
    if (k === 1) { addCap(s, p, [pile.cards[0], d]); removePile(s, pile); ev.push(mn + '월 ' + cardLabel(d) + ' 짝 맞춰 두 장 획득'); return true; }
    if (k === 2) { const got = pile.cards.slice(); got.push(d); addCap(s, p, got); removePile(s, pile); ev.push(mn + '월 세 장을 한꺼번에 획득'); return true; }
    const got = pile.cards.slice(); got.push(d);
    addCap(s, p, got);
    if (pile.beok) beokReward(s, p, pile.beok, mn, ev);
    removePile(s, pile);
    ev.push(mn + '월 네 장을 한꺼번에 획득');
    return true;
  }

  /* ---------- 패 내기 ---------- */
  function playCard(state, action) {
    if (state.phase !== 'play') return { ok: false, error: '지금은 패를 낼 수 없습니다.' };
    if (!action || !action.card) return { ok: false, error: '낼 패를 골라 주세요.' };
    const p = state.turn;
    if (state.hands[p].indexOf(action.card) < 0) return { ok: false, error: '손에 없는 패입니다.' };
    const s = clone(state);
    const ev = [];
    const hand = s.hands[p];
    const ci = cardInfo(action.card), m = ci.m, mn = MONTH_NAMES[m];
    let capturedAny = false;
    const turnNo = s.turnSeq;
    s.turnSeq++;

    if (action.bomb) {
      const same = hand.filter(id => cardInfo(id).m === m);
      const pile = findPile(s, m);
      if (same.length !== 3 || !pile || pile.cards.length !== 1) return { ok: false, error: '폭탄을 낼 수 없습니다.' };
      for (const id of same) hand.splice(hand.indexOf(id), 1);
      addCap(s, p, [pile.cards[0]].concat(same));
      removePile(s, pile);
      s.bombCount[p]++;
      capturedAny = true;
      ev.push(mn + '월 폭탄! 네 장을 한꺼번에 가져갑니다 (이기면 점수 ×2)');
      if (stealFromOpponents(s, p, 1)) ev.push('폭탄 보너스로 상대 피를 한 장씩 가져왔습니다');
      for (let k = 0; k < 2; k++) {
        if (s.deck.length === 0) break;
        const d = s.deck.pop();
        const last = (s.deck.length === 0);
        const ctx = { bomb: true, placed: false, matchedFrom: 0, played: null };
        if (resolveDraw(s, p, d, ctx, last, ev)) capturedAny = true;
      }
    } else {
      hand.splice(hand.indexOf(action.card), 1);
      const pile = findPile(s, m);
      const k = pile ? pile.cards.length : 0;
      const ctx = { placed: false, matchedFrom: 0, played: action.card };
      if (k === 0) {
        s.floor.push({ m: m, cards: [action.card], beok: null });
        ctx.placed = true;
      } else if (k === 1) {
        const top = s.deck.length ? s.deck[s.deck.length - 1] : null;
        const finalDraw = s.deck.length === 1;
        if (top && cardInfo(top).m === m && !finalDraw) {
          // 뻑: 세 장이 바닥에 쌓인다
          pile.cards.push(action.card);
          const d = s.deck.pop();
          pile.cards.push(d);
          pile.beok = { owner: p, seq: turnNo };
          ev.push(mn + '월 뻑! ' + cardLabel(action.card) + '·' + cardLabel(d) + ' — 세 장이 바닥에 남았습니다');
          ctx.beok = true;
        } else {
          addCap(s, p, [pile.cards[0], action.card]); removePile(s, pile);
          ctx.matchedFrom = 1; capturedAny = true;
          ev.push(mn + '월 ' + cardLabel(action.card) + '·' + cardLabel(pile.cards[0]) + ' 짝 맞춰 획득');
        }
      } else if (k === 2) {
        let pickId = action.pick;
        if (!pickId || pile.cards.indexOf(pickId) < 0) {
          const a = cardInfo(pile.cards[0]), b = cardInfo(pile.cards[1]);
          if (a.kind === b.kind && a.pi === b.pi && a.dan === b.dan) pickId = pile.cards[0];
          else return { ok: false, error: '바닥의 두 장 중 어느 패를 가져올지 골라 주세요.', needPick: pile.cards.slice(), card: action.card };
        }
        const taken = [pickId, action.card];
        addCap(s, p, taken);
        pile.cards.splice(pile.cards.indexOf(pickId), 1);
        ctx.matchedFrom = 2; capturedAny = true;
        ev.push(mn + '월 ' + cardLabel(pickId) + '·' + cardLabel(action.card) + ' 짝 맞춰 획득');
      } else {
        const got = pile.cards.concat([action.card]);
        addCap(s, p, got);
        if (pile.beok) beokReward(s, p, pile.beok, mn, ev);
        removePile(s, pile);
        ctx.matchedFrom = k; capturedAny = true;
        ev.push(mn + '월 ' + got.length + '장을 한꺼번에 가져왔습니다');
      }
      if (!ctx.beok && s.deck.length > 0) {
        const d = s.deck.pop();
        const last = (s.deck.length === 0);
        if (resolveDraw(s, p, d, ctx, last, ev)) capturedAny = true;
      }
      if (ctx.beok) { /* 뻑이면 그 턴 끝 */ }
    }

    const lastTurn = allHandsEmpty(s);
    if (capturedAny && !lastTurn && s.floor.length === 0) {
      ev.push('싹쓸이! 바닥을 다 비웠습니다 — 상대 피를 한 장씩');
      stealFromOpponents(s, p, 1);
    }

    s.events = ev;
    s.lastMove = { p: p, card: action.card, bomb: !!action.bomb, events: ev };

    if (lastTurn) {
      const sc = score(s.cap[p]);
      if (sc.base >= s.threshold) finish(s, p, 'last');
      else finishNaqari(s);
      return { ok: true, state: s, events: ev };
    }

    s.turn = nextWithCards(s, p);
    const sc = score(s.cap[p]);
    const prev = s.went[p] ? s.goAt[p] : s.threshold - 1;
    if (sc.base >= s.threshold && sc.base > prev) { s.phase = 'go'; s.pendingGo = p; }
    return { ok: true, state: s, events: ev };
  }

  /* ---------- 고 / 스톱 ---------- */
  function decideGo(state, choice) {
    if (state.phase !== 'go') return { ok: false, error: '지금은 고/스톱을 고를 때가 아닙니다.' };
    const s = clone(state);
    const p = s.pendingGo;
    const sc = score(s.cap[p]);
    if (choice === 'stop') {
      finish(s, p, 'stop');
      s.events = [pname(s, p) + ' 스톱! ' + sc.base + '점으로 이겼습니다'];
      return { ok: true, state: s, events: s.events };
    }
    s.goCount[p]++; s.goAt[p] = sc.base; s.went[p] = true; s.pendingGo = null; s.phase = 'play';
    s.turn = nextWithCards(s, p);
    s.events = [pname(s, p) + ' 고! (' + s.goCount[p] + '고, ' + sc.base + '점)'];
    s.lastMove = { p: p, go: true, events: s.events };
    return { ok: true, state: s, events: s.events };
  }

  function finish(s, winner, how) {
    const sc = score(s.cap[winner]);
    const g = s.goCount[winner];
    const raw = g <= 2 ? (sc.base + g) : (sc.base + g) * Math.pow(2, g - 2);
    let mult = 1;
    const factors = [];
    if (sc.yeolCount >= 7) { mult *= 2; factors.push('멍따(열끗 ' + sc.yeolCount + '장) ×2'); }
    if (s.bombCount[winner] > 0) { const b = Math.pow(2, s.bombCount[winner]); mult *= b; factors.push('폭탄 ' + s.bombCount[winner] + '번 ×' + b); }
    if (s.naqariMult > 1) { mult *= s.naqariMult; factors.push('앞 판 나가리 ×' + s.naqariMult); }
    const pay = [];
    const losers = [];
    let total = 0;
    for (let i = 0; i < s.n; i++) {
      if (i === winner) { pay.push(0); continue; }
      const lsc = score(s.cap[i]);
      let m = 1; const park = [];
      if (sc.gwangPts > 0 && lsc.gwangCount === 0) { m *= 2; park.push('광박'); }
      if (sc.piPts > 0 && lsc.piCount <= s.piParkLimit) { m *= 2; park.push('피박'); }
      if (s.went[i]) { m *= 2; park.push('고박'); }
      const amt = Math.round(raw * mult * m);
      pay.push(-amt); total += amt;
      losers.push({ idx: i, name: s.players[i].name, park: park, amount: amt });
    }
    pay[winner] = total;
    for (let i = 0; i < s.n; i++) s.totals[i] += pay[i];
    s.result = {
      winner: winner, winnerName: s.players[winner].name, how: how,
      base: sc.base, go: g, raw: raw, mult: mult, factors: factors,
      payouts: pay, total: total, losers: losers, breakdown: sc.breakdown,
      naqariMult: s.naqariMult, scores: s.players.map((pl, i) => score(s.cap[i])),
      roundNo: s.roundNo
    };
    s.phase = 'over';
    s.pendingGo = null;
  }

  function finishNaqari(s) {
    s.result = {
      winner: null, how: 'naqari', naqariMult: s.naqariMult, roundNo: s.roundNo,
      scores: s.players.map((pl, i) => score(s.cap[i])), payouts: s.players.map(() => 0)
    };
    s.phase = 'over';
    s.pendingGo = null;
    s.naqariStreak++;
    s.naqariMult = Math.min(8, s.naqariMult * 2);
  }

  function nextRound(state) {
    const s = clone(state);
    const last = s.result;
    s.roundNo++;
    if (last && last.winner != null) { s.leader = last.winner; s.naqariMult = 1; s.naqariStreak = 0; }
    s.turnSeq = 0;
    dealRound(s);
    return s;
  }

  /* ---------- 컴퓨터 두기 ---------- */
  function kindValue(ci) {
    if (ci.gwang) return 5;
    if (ci.yeolkkeut) return ci.godori ? 4.6 : 3.2;
    if (ci.tti) return ci.dan ? 3.6 : 2.4;
    return ci.pi === 2 ? 2.2 : 1;
  }
  function unknownOfMonth(s, p, m) {
    // 내가 볼 수 없는(더미 + 상대 손패) 같은 달 패 수
    let seen = 0;
    for (const pile of s.floor) for (const id of pile.cards) if (cardInfo(id).m === m) seen++;
    for (let i = 0; i < s.n; i++) for (const id of s.cap[i]) if (cardInfo(id).m === m) seen++;
    for (const id of s.hands[p]) if (cardInfo(id).m === m) seen++;
    // 상대들이 이미 먹은 패는 cap에 포함되어 seen에 들어감
    return Math.max(0, 4 - seen);
  }
  function baseGain(s, p, extra) {
    return score(s.cap[p].concat(extra)).base - score(s.cap[p]).base;
  }
  function aiPlayAction(s) {
    const p = s.turn, hand = s.hands[p], diff = s.players[p].diff || 'normal';
    const legal = legalActions(s);
    const cands = [];
    const handMonths = {};
    for (const id of hand) { const m = cardInfo(id).m; handMonths[m] = (handMonths[m] || 0) + 1; }

    for (const m of legal.bombs) {
      const pile = findPile(s, m);
      const bombCards = hand.filter(id => cardInfo(id).m === m);
      const gain = baseGain(s, p, [pile.cards[0]].concat(bombCards));
      let sc = 6 + kindValue(cardInfo(pile.cards[0])) + gain;
      cands.push({ action: { card: bombCards[0], bomb: true }, score: sc });
    }

    for (const id of hand) {
      const ci = cardInfo(id), m = ci.m;
      const pile = findPile(s, m), k = pile ? pile.cards.length : 0;
      let sc = 0, pick = null, capture = null;
      if (k === 0) {
        const unk = unknownOfMonth(s, p, m) - 1; // 나 말고 남은 모르는 장
        sc = -kindValue(ci) * 0.9;
        if (unk <= 0) sc += 1.3;                 // 어차피 못 먹을 패면 먼저 버린다
        if (handMonths[m] >= 2) sc -= 0.7;       // 짝은 아껴 둔다
        if (legal.bombs.indexOf(m) >= 0) sc -= 2.0;
      } else if (k === 1) {
        capture = [pile.cards[0], id];
        sc = kindValue(cardInfo(pile.cards[0])) + 0.9 * baseGain(s, p, capture);
        const unk = unknownOfMonth(s, p, m) - 1; // 나 뺀 나머지(바닥 포함) 중 모르는 장
        if (unk > 0 && s.deck.length > 0) sc -= (unk / s.deck.length) * 3.0;
        if (handMonths[m] >= 2) sc += 0.4;
      } else if (k === 2) {
        const a = cardInfo(pile.cards[0]), b = cardInfo(pile.cards[1]);
        pick = kindValue(a) >= kindValue(b) ? pile.cards[0] : pile.cards[1];
        capture = [pick, id];
        sc = Math.max(kindValue(a), kindValue(b)) + 0.9 * baseGain(s, p, capture) + 0.3;
      } else {
        const got = pile.cards.concat([id]);
        sc = 6 + 0.4 * got.reduce((t, c) => t + kindValue(cardInfo(c)), 0) + 0.9 * baseGain(s, p, got);
      }
      cands.push({ action: { card: id, pick: pick }, score: sc });
    }
    if (cands.length === 0) return null;

    if (diff === 'easy') {
      // 쉬움: 당장 눈에 보이는 것만 — 바닥에서 가져올 수 있는 패가 있으면 그중 아무거나, 없으면 아무 패나
      let best = -1e9;
      const easyCands = [];
      for (const c of cands) {
        const ci = cardInfo(c.action.card), m = ci.m;
        const pile = findPile(s, m);
        let e = 0;
        if (pile) {
          if (c.action.bomb) e = 5;
          else if (pile.cards.length === 1) e = kindValue(cardInfo(pile.cards[0]));
          else if (pile.cards.length === 2) e = 4;
          else e = 5;
        }
        if (e > best) { best = e; easyCands.length = 0; easyCands.push(c); }
        else if (e === best) easyCands.push(c);
      }
      return easyCands[Math.floor(rng() * easyCands.length)].action;
    }
    // 보통: 가장 점수가 높은 수 + 약간의 실수 여지
    let best = -1e9;
    for (const c of cands) if (c.score > best) best = c.score;
    const top = cands.filter(c => c.score >= best - 1.2);
    return top[Math.floor(rng() * top.length)].action;
  }

  function aiGoChoice(s) {
    const p = s.pendingGo, diff = s.players[p].diff || 'normal';
    const sc = score(s.cap[p]);
    if (diff === 'easy') return 'stop';
    const turnsLeft = s.deck.length;
    const over = sc.base - s.threshold;
    if (s.goCount[p] >= 2) return 'stop';
    if (turnsLeft <= 3) return 'stop';
    if (over >= 3) return 'stop';
    if (over >= 2 && turnsLeft <= 7) return 'stop';
    let oppBest = 0;
    for (let i = 0; i < s.n; i++) if (i !== p) oppBest = Math.max(oppBest, score(s.cap[i]).base);
    if (oppBest >= s.threshold - 1 && turnsLeft <= 8) return 'stop';
    return 'go';
  }

  function aiAction(s) {
    if (s.phase === 'go') {
      if (!s.players[s.pendingGo].cpu) return null;
      const choice = aiGoChoice(s);
      return choice === 'stop' ? { type: 'go', choice: 'stop' } : { type: 'go', choice: 'go' };
    }
    if (s.phase === 'play' && s.players[s.turn].cpu) {
      const a = aiPlayAction(s);
      if (!a) return null;
      return { type: 'play', action: a };
    }
    return null;
  }

  global.Hwatu = {
    MONTH_NAMES: MONTH_NAMES, DECK: DECK,
    cardInfo: cardInfo, cardLabel: cardLabel,
    score: score, newGame: newGame, legalActions: legalActions, pickOptions: pickOptions,
    playCard: playCard, decideGo: decideGo, nextRound: nextRound,
    aiAction: aiAction, aiPlayAction: aiPlayAction, aiGoChoice: aiGoChoice,
    setRng: setRng
  };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
