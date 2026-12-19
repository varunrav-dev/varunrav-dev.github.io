(function(){
  var canvas=document.getElementById('chCanvas');
  var statusEl=document.getElementById('chStatus');
  var scoreEl=document.getElementById('chScore');
  var newBtn=document.getElementById('chNew');
  if(!canvas)return;
  var ctx=canvas.getContext('2d');

  var COLS=10, ROWS=12, CELL=48;
  var W=COLS*CELL, H=ROWS*CELL;
  var dpr=Math.max(1,Math.min(2,window.devicePixelRatio||1));
  canvas.width=W*dpr; canvas.height=H*dpr;
  ctx.scale(dpr,dpr);

  // rows: 0 goal, 1-5 road, 6 median, 7-10 road, 11 start
  var LANES=[1,2,3,4,5,7,8,9,10];
  var CAR_COLORS=['#1d4ed8','#dc2626','#0891b2','#ca8a04','#7c3aed','059669'.replace(/^/,'#')];
  var lanes=[], chicken, lives, crossings, level, state, hitTimer;

  function buildLanes(){
    lanes=LANES.map(function(row,i){
      var dir=(i%2===0)?-1:1;
      var speed=(70+((i*37)%60))*1;
      var carW=CELL*(1.4+((i*13)%10)/10);
      var count=2+((i*7)%2);
      var cars=[];
      var gap=(W+200)/count;
      var off=(i*173)%gap;
      for(var k=0;k<count;k++){
        cars.push({x:off+k*gap-100,w:carW,color:CAR_COLORS[(i+k)%CAR_COLORS.length]});
      }
      return {row:row,dir:dir,speed:speed,cars:cars};
    });
  }
  function laneFor(row){
    for(var i=0;i<lanes.length;i++)if(lanes[i].row===row)return lanes[i];
    return null;
  }
  function resetChicken(){
    chicken={col:Math.floor(COLS/2),row:ROWS-1};
  }
  function setStatus(t){statusEl.textContent=t}
  function setScore(){
    scoreEl.textContent='Crossings: '+crossings+' \u00b7 Lives: '+lives;
  }
  function newGame(){
    buildLanes();
    level=1;crossings=0;lives=3;state='playing';hitTimer=0;
    resetChicken();
    setStatus('Get the chicken to the other side. Arrow keys, WASD, swipe, or the buttons.');
    setScore();
  }
  function move(dc,dr){
    if(state!=='playing')return;
    var nc=chicken.col+dc, nr=chicken.row+dr;
    if(nc<0||nc>=COLS||nr<0||nr>=ROWS)return;
    chicken.col=nc; chicken.row=nr;
    if(nr===0){
      crossings++; level++;
      lanes.forEach(function(l){l.speed*=1.12});
      setStatus('Made it across! The traffic speeds up. Keep going.');
      setScore();
      resetChicken();
    }
  }
  function onHit(){
    lives--;
    setScore();
    if(lives<=0){
      state='over';
      setStatus('Game over, the traffic got the chicken. Start a new game to play again.');
    }else{
      state='hit'; hitTimer=0.9;
      setStatus('Ouch, a car got the chicken. '+lives+(lives===1?' life':' lives')+' left.');
      resetChicken();
    }
  }
  function step(dt){
    if(state==='playing'||state==='hit'){
      lanes.forEach(function(l){
        l.cars.forEach(function(car){
          car.x+=l.dir*l.speed*level*0.55*dt;
          if(l.dir>0&&car.x>W+60)car.x=-car.w-60;
          if(l.dir<0&&car.x<-car.w-60)car.x=W+60;
        });
      });
    }
    if(state==='hit'){
      hitTimer-=dt;
      if(hitTimer<=0){state='playing';setStatus('Get the chicken to the other side.')}
    }
    if(state==='playing'){
      var lane=laneFor(chicken.row);
      if(lane){
        var cx=chicken.col*CELL+CELL*0.5;
        var half=CELL*0.32;
        for(var i=0;i<lane.cars.length;i++){
          var car=lane.cars[i];
          if(cx+half>car.x+4&&cx-half<car.x+car.w-4){onHit();break}
        }
      }
    }
  }
  function rr(x,y,w,h,r){
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
  }
  function drawChicken(){
    var x=chicken.col*CELL, y=chicken.row*CELL;
    var blink=(state==='hit'&&Math.floor(hitTimer*10)%2===0);
    if(blink)return;
    // legs
    ctx.strokeStyle='#d97706';ctx.lineWidth=2.4;
    ctx.beginPath();
    ctx.moveTo(x+CELL*0.42,y+CELL*0.78);ctx.lineTo(x+CELL*0.42,y+CELL*0.92);
    ctx.moveTo(x+CELL*0.58,y+CELL*0.78);ctx.lineTo(x+CELL*0.58,y+CELL*0.92);
    ctx.stroke();
    // body
    ctx.fillStyle='#ffffff';
    ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1.6;
    ctx.beginPath();
    ctx.ellipse(x+CELL*0.5,y+CELL*0.52,CELL*0.3,CELL*0.3,0,0,Math.PI*2);
    ctx.fill();ctx.stroke();
    // comb
    ctx.fillStyle='#dc2626';
    ctx.beginPath();
    ctx.arc(x+CELL*0.5,y+CELL*0.2,CELL*0.09,0,Math.PI*2);
    ctx.arc(x+CELL*0.6,y+CELL*0.24,CELL*0.07,0,Math.PI*2);
    ctx.fill();
    // beak
    ctx.fillStyle='#f59e0b';
    ctx.beginPath();
    ctx.moveTo(x+CELL*0.5,y+CELL*0.36);
    ctx.lineTo(x+CELL*0.62,y+CELL*0.42);
    ctx.lineTo(x+CELL*0.5,y+CELL*0.48);
    ctx.closePath();ctx.fill();
    // eye
    ctx.fillStyle='#17202e';
    ctx.beginPath();
    ctx.arc(x+CELL*0.42,y+CELL*0.42,CELL*0.045,0,Math.PI*2);
    ctx.fill();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    for(var r=0;r<ROWS;r++){
      var lane=laneFor(r);
      if(lane){
        ctx.fillStyle=(r%2===0)?'#dde3ec':'#d3dae5';
        ctx.fillRect(0,r*CELL,W,CELL);
        ctx.strokeStyle='rgba(255,255,255,.85)';
        ctx.lineWidth=2;
        ctx.setLineDash([16,14]);
        ctx.beginPath();
        ctx.moveTo(0,r*CELL+CELL/2);
        ctx.lineTo(W,r*CELL+CELL/2);
        ctx.stroke();
        ctx.setLineDash([]);
      }else if(r===0){
        ctx.fillStyle='#c8e6c9';
        ctx.fillRect(0,0,W,CELL);
        ctx.fillStyle='#15803d';
        for(var gx=0;gx<COLS;gx++){
          ctx.fillRect(gx*CELL+CELL*0.28,CELL*0.34,CELL*0.44,CELL*0.1);
        }
      }else{
        ctx.fillStyle='#e7f4e4';
        ctx.fillRect(0,r*CELL,W,CELL);
      }
    }
    lanes.forEach(function(l){
      l.cars.forEach(function(car){
        var y=l.row*CELL+CELL*0.16, h=CELL*0.68;
        ctx.fillStyle=car.color;
        rr(car.x,y,car.w,h,7);ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.75)';
        var wy=y+h*0.18, wh=h*0.3;
        if(l.dir>0){
          rr(car.x+car.w*0.62,wy,car.w*0.24,wh,3);ctx.fill();
        }else{
          rr(car.x+car.w*0.14,wy,car.w*0.24,wh,3);ctx.fill();
        }
        ctx.fillStyle='#1f2937';
        ctx.beginPath();
        ctx.arc(car.x+car.w*0.24,y+h-1,4,0,Math.PI*2);
        ctx.arc(car.x+car.w*0.76,y+h-1,4,0,Math.PI*2);
        ctx.fill();
      });
    });
    drawChicken();
  }
  var last=0;
  function loop(ts){
    var dt=Math.min(0.05,(ts-last)/1000||0);
    last=ts;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  document.addEventListener('keydown',function(e){
    var k=e.key;
    var map={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],W:[0,-1],S:[0,1],A:[-1,0],D:[1,0]};
    if(map[k]){
      if(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))return;
      e.preventDefault();
      move(map[k][0],map[k][1]);
    }
  });
  var pad=document.querySelectorAll('.ch-pad button');
  pad.forEach(function(btn){
    btn.addEventListener('click',function(){
      move(parseInt(btn.getAttribute('data-dx'),10),parseInt(btn.getAttribute('data-dy'),10));
    });
  });
  var touchStart=null;
  canvas.addEventListener('touchstart',function(e){
    if(e.touches.length===1)touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};
  },{passive:true});
  canvas.addEventListener('touchend',function(e){
    if(!touchStart)return;
    var t=e.changedTouches[0];
    var dx=t.clientX-touchStart.x, dy=t.clientY-touchStart.y;
    touchStart=null;
    if(Math.abs(dx)<18&&Math.abs(dy)<18){move(0,-1);return}
    if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1,0);
    else move(0,dy>0?1:-1);
  });
  newBtn.addEventListener('click',newGame);
  newGame();
  requestAnimationFrame(loop);
})();
