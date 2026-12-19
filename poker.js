(() => {
  'use strict';
  const ranks = '23456789TJQKA';
  const suits = ['♠', '♥', '♣', '♦'];
  const suitNames = ['spades', 'hearts', 'clubs', 'diamonds'];
  const names = ['high card', 'one pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush'];
  const streets = ['Preflop', 'Flop', 'Turn', 'River'];
  const bigBlind = 10;
  const rank = c => c % 13 + 2;
  function cmp(a, b) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0);
    }
    return 0;
  }
  function five(cards) {
    const sorted = cards.map(rank).sort((a,b) => b-a);
    const counts = new Map();
    sorted.forEach(r => counts.set(r, (counts.get(r) || 0) + 1));
    const g = [...counts].sort(([r,n],[s,m]) => m-n || s-r);
    const a = g[0][0], b = g[1][0];
    const flush = cards.every(c => (c / 13 | 0) === (cards[0] / 13 | 0));
    const straight = g.length === 5 && (sorted[0]-sorted[4] === 4 ? sorted[0] : sorted.join(',') === '14,5,4,3,2' ? 5 : 0);
    if (flush && straight) return [8,straight];
    if (g[0][1] === 4) return [7,a,b];
    if (g[0][1] === 3 && g[1][1] === 2) return [6,a,b];
    if (flush) return [5,...sorted];
    if (straight) return [4,straight];
    if (g[0][1] === 3) return [3,a,...g.slice(1).map(x => x[0])];
    if (g[0][1] === 2 && g[1][1] === 2) return [2,a,b,g[2][0]];
    if (g[0][1] === 2) return [1,a,...g.slice(1).map(x => x[0])];
    return [0,...sorted];
  }
  function best(cards) {
    let score = [];
    const n = cards.length;
    for (let a=0;a<n-4;a++) for (let b=a+1;b<n-3;b++) for (let c=b+1;c<n-2;c++)
      for (let d=c+1;d<n-1;d++) for (let e=d+1;e<n;e++) {
        const s = five([cards[a],cards[b],cards[c],cards[d],cards[e]]);
        if (cmp(s,score) >= 0) score = s;
      }
    return score;
  }
  function dealtDeck(rand) {
    const deck = Array.from({length:52},(_,i) => i);
    for (let i=51;i>0;i--) {
      const j = Math.floor(rand()*(i+1));
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    return deck;
  }
  class Table {
    constructor(rand = Math.random) { this.rand = rand; this.reset(); }
    reset() {
      this.stack = [200,200]; this.pot = 0; this.hand = 0; this.actor = null;
      this.street = 0; this.hole = [[],[]]; this.board = []; this.show = false;
      this.status = 'Deal a hand to start.'; this.last = '';
    }
    deal() {
      if (this.actor !== null || this.stack.includes(0)) return false;
      this.dealer = this.hand++ % 2;
      this.deck = dealtDeck(this.rand);
      this.hole = [[this.deck.pop(),this.deck.pop()],[this.deck.pop(),this.deck.pop()]];
      this.board = []; this.pot = 0; this.street = 0; this.show = false;
      this.last = ''; this.resetStreet();
      const blind = Math.min(...this.stack);
      this.pay(this.dealer,Math.min(5,blind));
      this.pay(1-this.dealer,Math.min(bigBlind,blind));
      this.turn(this.dealer);
      return true;
    }
    pay(p,n) { this.stack[p]-=n; this.paid[p]+=n; this.pot+=n; }
    resetStreet() { this.paid = [0,0]; this.acted = [false,false]; this.minRaise = bigBlind; }
    turn(p) {
      // When chips are all-in, only a player who still owes chips gets a decision.
      if (this.stack.includes(0) && (this.paid[0] === this.paid[1] || this.paid[p] >= this.paid[1-p])) {
        if (this.paid[0] === this.paid[1]) { while (this.board.length < 5) this.board.push(this.deck.pop()); this.finish(null); return; }
        p = 1-p;
      }
      this.actor = p;
      this.status = p === 0 ? 'Your turn.' : 'Computer is thinking…';
    }
    legal() {
      const p = this.actor;
      if (p === null) return null;
      const q = 1-p, call = Math.max(0,this.paid[q]-this.paid[p]);
      const high = Math.max(...this.paid);
      const cap = Math.min(this.paid[p]+this.stack[p],this.paid[q]+this.stack[q]);
      const wager = cap > high ? {min: Math.min(high+this.minRaise,cap), max: cap, raise: high>0} : null;
      return {call, wager};
    }
    act(action, target) {
      const l = this.legal();
      if (!l || !['fold','call','bet'].includes(action)) return false;
      if (action==='bet' && (!l.wager || !Number.isSafeInteger(target) || target<l.wager.min || target>l.wager.max)) return false;
      const p = this.actor, q = 1-p;
      if (action==='fold') { this.last = ''; this.finish(q); return true; }
      const n = action==='bet' ? target-this.paid[p] : l.call;
      if (n > this.stack[p]) throw Error('Bet exceeds stack');
      if (action==='bet') {
        this.last = `${p===0?'You':'Computer'} ${l.wager.raise ? (p===0?'raise to':'raises to') : (p===0?'bet':'bets')} ${target}.`;
        this.minRaise = Math.max(this.minRaise,target-Math.max(...this.paid));
        this.acted[q] = false;
      } else {
        this.last = p===0 ? (l.call ? `You call ${n}.` : 'You check.') : (l.call ? `Computer calls ${n}.` : 'Computer checks.');
      }
      this.pay(p,n);
      this.acted[p] = true;
      if (this.paid[0] !== this.paid[1] || (!this.stack.includes(0) && !this.acted.every(Boolean))) this.turn(q);
      else if (this.street === 3 || this.stack.includes(0)) {
        while (this.board.length < 5) this.board.push(this.deck.pop());
        this.finish(null);
      } else {
        this.street++;
        while (this.board.length < this.street+2) this.board.push(this.deck.pop());
        this.resetStreet(); this.turn(1-this.dealer);
      }
      return true;
    }
    finish(foldWinner) {
      const amount = this.pot;
      const scores = foldWinner===null ? this.hole.map(h => best([...h,...this.board])) : null;
      const order = scores ? cmp(...scores) : 0;
      const winner = scores ? order>0 ? 0 : order<0 ? 1 : null : foldWinner;
      this.show = Boolean(scores);
      if (winner === null) {
        this.stack = this.stack.map((n,p) => n+Math.floor(amount/2)+(p===1-this.dealer?amount%2:0));
        this.status = `Split pot: both have ${names[scores[0][0]]}.`;
      } else {
        this.stack[winner] += amount;
        this.status = scores ? `${winner===0?'You win':'Computer wins'} ${amount} chips with ${names[scores[winner][0]]}.`
          : winner===0 ? `Computer folds. You win ${amount} chips.` : `You fold. Computer wins ${amount} chips.`;
      }
      this.pot = 0; this.actor = null;
      if (this.stack[0]===0) this.status += ' Computer wins the match.';
      if (this.stack[1]===0) this.status += ' You win the match!';
    }
    computer() {
      if (this.actor !== 1) return;
      const l = this.legal();
      // Approximate equity using only the computer's cards and public cards.
      const own = this.hole[1], board = this.board;
      const known = new Set([...own,...board]);
      const unknown = Array.from({length:52},(_,i) => i).filter(c => !known.has(c));
      let wins = 0;
      const trials = 64;
      for (let i=0;i<trials;i++) {
        const sample = unknown.slice();
        for (let j=0;j<7-board.length;j++) {
          const k = j+Math.floor(this.rand()*(sample.length-j));
          [sample[j],sample[k]] = [sample[k],sample[j]];
        }
        const full = [...board,...sample.slice(2,7-board.length)];
        const result = cmp(best([...own,...full]),best([...sample.slice(0,2),...full]));
        wins += result>0?1:result===0?.5:0;
      }
      const equity = wins/trials, roll = this.rand();
      const odds = l.call/(this.pot+l.call || 1);
      if (l.call && equity<odds+.035 && roll<.92) this.act('fold');
      else if (l.wager && ((equity>.59 && roll<.86) || (!l.call && roll<.08))) this.act('bet',l.wager.min);
      else this.act('call');
    }
  }

  if (typeof module !== 'undefined') module.exports = {Table,best,cmp};
  if (typeof document === 'undefined' || !document.getElementById('poker')) return;
  const $ = id => document.getElementById(id);
  const t = new Table();
  const ids = ['pkFold','pkCall','pkBet'];
  const amount = $('pkAmount');
  let pending;
  function showAmount() {
    const w = t.actor===0 ? t.legal().wager : null;
    if (!w) return;
    $('pkAmountValue').textContent = `${amount.value} chips`;
    amount.setAttribute('aria-valuetext',`${amount.value} chips`);
    $('pkBet').textContent = `${w.raise ? 'Raise to' : 'Bet'} ${amount.value}`;
  }
  function cards(id, values, count, hide = false) {
    $(id).replaceChildren(...Array.from({length:count},(_,i) => {
      const el = document.createElement('span'), card = values[i];
      el.className = 'pk-card';
      if (card === undefined || hide) {
        el.classList.add(hide && card!==undefined ? 'pk-back' : 'pk-empty');
        el.setAttribute('aria-label',hide && card!==undefined ? 'Face-down card' : 'Undealt card');
      } else {
        const suit = card/13 | 0, r = ranks[card%13].replace('T','10');
        if (suit%2) el.classList.add('pk-red');
        el.textContent = `${r}${suits[suit]}`;
        el.setAttribute('aria-label',`${({A:'Ace',K:'King',Q:'Queen',J:'Jack'})[r] || r} of ${suitNames[suit]}`);
      }
      el.setAttribute('role','img');
      return el;
    }));
  }
  function focusButton(el) { if (el && !el.hidden && !el.disabled) el.focus({preventScroll:true}); }
  function render() {
    const localFocus = [...ids,'pkDeal','pkReset','pkStatus','pkAmount','pkMin','pkMax'].some(id => document.activeElement === $(id));
    const l = t.actor===0 ? t.legal() : null;
    const btn = $('pkDeal');
    $('pkYou').textContent = t.stack[0]; $('pkCpu').textContent = t.stack[1]; $('pkPot').textContent = t.pot;
    $('pkPhase').textContent = t.hand ? `Hand ${t.hand} · ${t.actor===null?'Complete':streets[t.street]}` : 'Ready to play';
    $('pkDealer').textContent = t.hand ? (t.dealer===0?'You have the dealer button':'Computer has the dealer button') : 'Blinds 5 / 10';
    $('pkStatus').textContent = `${t.last?t.last+' ':''}${t.status}${l ? l.call ? ` ${l.call} to call.` : ' You can check.' : ''}`;
    btn.disabled = t.actor!==null || t.stack.includes(0);
    btn.textContent = t.hand ? 'Next hand' : 'Deal hand';
    $('pkCall').textContent = l && l.call ? `Call ${l.call}` : 'Check';
    const w = l && l.wager;
    $('pkSizing').hidden = !w;
    amount.disabled = $('pkMin').disabled = $('pkMax').disabled = !w || w.min===w.max;
    for (const id of ids) $(id).disabled = !l || (id==='pkBet' && !w);
    if (w) {
      amount.min = w.min; amount.max = w.max; amount.value = w.min;
      $('pkAmountLabel').textContent = w.raise ? 'Raise to (total this round)' : 'Bet amount';
      $('pkAmountBounds').textContent = w.min===w.max ? `Only ${w.min} chips fits the stacks.` : `${w.min} to ${w.max} chips`;
      showAmount();
    } else $('pkBet').textContent = 'Bet / raise';
    cards('pkBoard',t.board,5); cards('pkPlayer',t.hole[0],2); cards('pkOpponent',t.hole[1],2,!t.show);
    $('pkReset').disabled = !t.hand;
    if (localFocus && (document.activeElement.disabled || document.activeElement === $('pkStatus')) && t.actor!==1) {
      focusButton(l ? $('pkCall') : btn.disabled ? $('pkReset') : btn);
    } else if (localFocus && document.activeElement.disabled && t.actor===1) {
      focusButton($('pkStatus'));
    }
    clearTimeout(pending);
    if (t.actor===1) pending = setTimeout(() => { t.computer(); render(); },380);
  }
  $('pkDeal').addEventListener('click', () => { if (t.deal()) render(); });
  $('pkReset').addEventListener('click', () => { t.reset(); render(); focusButton($('pkDeal')); });
  amount.addEventListener('input',showAmount);
  $('pkMin').addEventListener('click', () => { amount.value = amount.min; showAmount(); });
  $('pkMax').addEventListener('click', () => { amount.value = amount.max; showAmount(); });
  ids.forEach((id,i) => $(id).addEventListener('click', () => {
    if (t.actor===0 && t.act(['fold','call','bet'][i],amount.valueAsNumber)) render();
  }));
  render();
})();
