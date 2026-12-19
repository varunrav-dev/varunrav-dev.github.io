(function(){
  var boardEl=document.getElementById('ckBoard');
  var statusEl=document.getElementById('ckStatus');
  var scoreEl=document.getElementById('ckScore');
  var newBtn=document.getElementById('ckNew');
  var board,selected=null,midChain=null,legal=[],turn='p',over=false,busy=false,quietPlies=0;

  function initBoard(){
    var b=[],r,c;
    for(r=0;r<8;r++){b.push([]);for(c=0;c<8;c++)b[r].push(0);}
    for(r=0;r<3;r++)for(c=0;c<8;c++)if((r+c)%2===1)b[r][c]='b';
    for(r=5;r<8;r++)for(c=0;c<8;c++)if((r+c)%2===1)b[r][c]='p';
    return b;
  }
  function isP(x){return x==='p'||x==='P'}
  function isB(x){return x==='b'||x==='B'}
  function dirs(x){
    if(x==='p')return [[-1,-1],[-1,1]];
    if(x==='b')return [[1,-1],[1,1]];
    return [[-1,-1],[-1,1],[1,-1],[1,1]];
  }
  function inB(r,c){return r>=0&&r<8&&c>=0&&c<8}
  function caps(b,r,c){
    var x=b[r][c],res=[],ds=dirs(x),i;
    for(i=0;i<ds.length;i++){
      var r1=r+ds[i][0],c1=c+ds[i][1],r2=r+2*ds[i][0],c2=c+2*ds[i][1];
      if(!inB(r2,c2)||b[r2][c2]!==0)continue;
      var mid=b[r1][c1];
      if(mid&&((isP(x)&&isB(mid))||(isB(x)&&isP(mid))))res.push({from:[r,c],to:[r2,c2],cap:[r1,c1]});
    }
    return res;
  }
  function movesFor(b,side){
    var capMoves=[],r,c,x;
    for(r=0;r<8;r++)for(c=0;c<8;c++){
      x=b[r][c];
      if(!x)continue;
      if(side==='p'?!isP(x):!isB(x))continue;
      capMoves=capMoves.concat(caps(b,r,c));
    }
    if(capMoves.length)return capMoves;
    var simple=[];
    for(r=0;r<8;r++)for(c=0;c<8;c++){
      x=b[r][c];
      if(!x)continue;
      if(side==='p'?!isP(x):!isB(x))continue;
      var ds=dirs(x);
      for(var i=0;i<ds.length;i++){
        var r1=r+ds[i][0],c1=c+ds[i][1];
        if(inB(r1,c1)&&b[r1][c1]===0)simple.push({from:[r,c],to:[r1,c1],cap:null});
      }
    }
    return simple;
  }
  function apply(b,m){
    var nb=b.map(function(row){return row.slice()});
    var x=nb[m.from[0]][m.from[1]];
    nb[m.from[0]][m.from[1]]=0;
    if(m.cap)nb[m.cap[0]][m.cap[1]]=0;
    var promoted=false;
    if(x==='p'&&m.to[0]===0){x='P';promoted=true}
    if(x==='b'&&m.to[0]===7){x='B';promoted=true}
    nb[m.to[0]][m.to[1]]=x;
    return {board:nb,promoted:promoted};
  }
  function completeMoves(b,side){
    var first=movesFor(b,side),out=[];
    first.forEach(function(m){expand(b,m,side,out)});
    return out;
  }
  function expand(b,m,side,out){
    var res=apply(b,m);
    if(m.cap&&!res.promoted){
      var more=caps(res.board,m.to[0],m.to[1]);
      if(more.length){
        more.forEach(function(nm){expand(res.board,nm,side,out)});
        return;
      }
    }
    out.push(res.board);
  }
  function val(b){
    var s=0;
    for(var r=0;r<8;r++)for(var c=0;c<8;c++){
      var x=b[r][c];
      if(x==='b')s+=100;
      else if(x==='B')s+=280;
      else if(x==='p')s-=100;
      else if(x==='P')s-=280;
    }
    return s;
  }
  function minimax(b,side,depth,alpha,beta){
    var ms=completeMoves(b,side);
    if(!ms.length)return side==='b'?100000+depth:-100000-depth;
    if(depth===0)return val(b);
    var i;
    if(side==='b'){
      var best=-Infinity;
      for(i=0;i<ms.length;i++){
        best=Math.max(best,minimax(ms[i],'p',depth-1,alpha,beta));
        alpha=Math.max(alpha,best);
        if(beta<=alpha)break;
      }
      return best;
    }
    var best=Infinity;
    for(i=0;i<ms.length;i++){
      best=Math.min(best,minimax(ms[i],'b',depth-1,alpha,beta));
      beta=Math.min(beta,best);
      if(beta<=alpha)break;
    }
    return best;
  }
  function pieceCounts(){
    var p=0,b=0;
    for(var r=0;r<8;r++)for(var c=0;c<8;c++){
      if(isP(board[r][c]))p++;
      else if(isB(board[r][c]))b++;
    }
    return [p,b];
  }
  function setStatus(t){statusEl.textContent=t}
  function findLegal(r,c){
    for(var i=0;i<legal.length;i++)if(legal[i].to[0]===r&&legal[i].to[1]===c)return legal[i];
    return null;
  }
  function render(){
    boardEl.innerHTML='';
    var c=pieceCounts();
    scoreEl.textContent='You: '+c[0]+' pieces · Computer: '+c[1];
    var dests={};
    legal.forEach(function(m){dests[m.to[0]+','+m.to[1]]=true});
    for(var r=0;r<8;r++){
      for(var c=0;c<8;c++){
        (function(r,c){
          var sq=document.createElement('button');
          sq.type='button';
          sq.className='ck-sq'+(((r+c)%2===1)?' dark':'');
          var x=board[r][c];
          var label='empty square';
          if(x){
            var pc=document.createElement('span');
            pc.className='ck-pc '+(isP(x)?'p':'b');
            if(x==='P'||x==='B')pc.textContent='K';
            pc.setAttribute('aria-hidden','true');
            sq.appendChild(pc);
            label=(isP(x)?'your ':'computer ')+((x==='P'||x==='B')?'king':'piece')+' at row '+(r+1)+', column '+(c+1);
          }
          if(selected&&selected[0]===r&&selected[1]===c)sq.classList.add('sel');
          if(dests[r+','+c]){sq.classList.add('move');label='move to row '+(r+1)+', column '+(c+1)}
          sq.setAttribute('aria-label',label);
          sq.addEventListener('click',function(){onSquare(r,c)});
          boardEl.appendChild(sq);
        })(r,c);
      }
    }
  }
  function onSquare(r,c){
    if(over||busy||turn!=='p')return;
    var m=findLegal(r,c);
    if(m){doStep(m);return}
    if(midChain)return;
    var x=board[r][c];
    if(x&&isP(x)){
      selected=[r,c];
      legal=movesFor(board,'p').filter(function(mv){return mv.from[0]===r&&mv.from[1]===c});
      if(!legal.length)selected=null;
      render();
    }
  }
  function doStep(m){
    var res=apply(board,m);
    board=res.board;
    quietPlies=(m.cap||res.promoted)?0:quietPlies+1;
    if(m.cap&&!res.promoted){
      var more=caps(board,m.to[0],m.to[1]);
      if(more.length){
        midChain=m.to;
        selected=m.to;
        legal=more;
        setStatus('Jump again, captures are forced.');
        render();
        return;
      }
    }
    midChain=null;selected=null;legal=[];
    turn='b';
    render();
    setStatus('The computer is thinking...');
    busy=true;
    setTimeout(botMove,380);
  }
  function botMove(){
    var ms=completeMoves(board,'b');
    if(!ms.length){busy=false;endGame('p');return}
    var best=-Infinity,chosen=[],i;
    for(i=0;i<ms.length;i++){
      var s=minimax(ms[i],'p',4,-Infinity,Infinity);
      if(s>best){best=s;chosen=[ms[i]]}
      else if(s===best)chosen.push(ms[i]);
    }
    board=chosen[Math.floor(Math.random()*chosen.length)];
    quietPlies++;
    busy=false;
    afterBot();
  }
  function afterBot(){
    var ms=movesFor(board,'p');
    if(!ms.length||pieceCounts()[0]===0){endGame('b');return}
    if(quietPlies>=60){over=true;setStatus('Draw, no captures in 60 moves. Start a new game to replay.');render();return}
    turn='p';
    setStatus('Your move, you are green.');
    render();
  }
  function endGame(winner){
    over=true;
    if(winner==='p')setStatus('Game over, you win. Start a new game to play again.');
    else setStatus('Game over, the computer wins. Start a new game to play again.');
    render();
  }
  function newGame(){
    board=initBoard();
    selected=null;midChain=null;legal=[];
    turn='p';over=false;busy=false;quietPlies=0;
    setStatus('Your move: you are green, the computer is dark navy. Captures are forced.');
    render();
  }
  newBtn.addEventListener('click',newGame);
  newGame();
})();

