/* =====================================================================
   PERSONA CHARACTER SHEET  -  LOGIC
   Most changes (positions, colours, rules, EXP table) belong in config.js
   and style.css. Edit this file only to change HOW something is calculated.
   The two formulas you are most likely to want are in calc() below.
   ===================================================================== */
(function(){
  var C = window.SHEET_CONFIG;
  var T = C.expTable, MAXLV = T.length, KEY = C.storageKey;
  var W0 = C.width, H0 = C.height;
  var STATS = C.statBars, AFFS = C.affinityBoxes, STATES = C.affinityStates;
  var ROWS = C.skillRows, COLS = C.skillColumns, SOCIAL = C.socialStats;
  var MAXSOC = C.maxSocialRank, SOCBONUS = C.socialBonusPerRank;
  var GYMBONUS = 'gym'
  var GUTS = 'Guts';
  var HPBOOST = 'hpBoost';
  var SPBOOST = 'spBoost';


  function $(id){ return document.getElementById(id); }
  function num(v,min,max){ v=parseInt(v,10); if(isNaN(v)) v=min; if(v<min) v=min; if(max!==undefined&&v>max) v=max; return v; }
  function fmt(n){ return n.toLocaleString('en-US'); }
  function levelFor(e){ var l=1; for(var i=0;i<MAXLV;i++){ if(e>=T[i]) l=i+1; } return l; }
  function merge(a,b){ for(var k in b){ if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object') a[k]=merge(a[k],b[k]); else a[k]=b[k]; } return a; }
  function stateFor(code){ for(var i=0;i<STATES.length;i++) if(STATES[i].code===(code||'')) return STATES[i]; return STATES[0]; }

  /* ---------- a blank sheet ---------- */
  function fresh(){
    var stats={}, statGrowth={}; STATS.forEach(function(s){ stats[s.key]=C.rules.startingStats; statGrowth[s.key]=''; });
    var aff={}; AFFS.forEach(function(a){ aff[a.key]=''; });
    var sk=[]; ROWS.forEach(function(){ var r={}; COLS.forEach(function(c){ r[c.field]=''; }); sk.push(r); });
    var soc={}; SOCIAL.forEach(function(n){ soc[n]=0; });
    return { arcana:'', signature:'', persona:'', player:'', ac:'', level:1, exp:0, stats:stats, statGrowth:statGrowth,
             baseHP:C.rules.baseHP, baseSP:C.rules.baseSP, hpBoost:C.rules.hpBoost, spBoost:C.rules.spBoost, gym:C.rules.gym, hpCur:null, spCur:null,
             aff:aff, skills:sk, roles:{p:'',s:'',t:''}, social:soc, notes:'', visage:'' };
  }
  var S = fresh();
  try{ var raw=localStorage.getItem(KEY); if(raw) S=merge(fresh(),JSON.parse(raw)); }catch(e){}
  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
  function get(p){ var a=p.split('.'),o=S; for(var i=0;i<a.length;i++) o=o[a[i]]; return o; }
  function set(p,v){ var a=p.split('.'),o=S; for(var i=0;i<a.length-1;i++) o=o[a[i]]; o[a[a.length-1]]=v; }

  /* ---------- THE FORMULAS: change these to change how HP and SP are worked out ---------- */
  function calc(){
   var en=S.stats.EN, ma=S.stats.MA, lv=S.level,
    g=S.social[GUTS]||0, t=S.social[HPBOOST]||0,
    y=S.social[SPBOOST]||0, b=S.social[GYMBONUS]||0;
     
   var hg=Math.floor(en/5)*lv;                          // HP growth from Endurance
   var sg=Math.floor(Math.floor(ma/5)*lv/2);            // SP growth from Magic (half level, rounded down)
    return { hg:hg, sg:sg, g:g, t:t, y:y, b:b,
             hp: Math.floor((S.baseHP + en + hg + b + g*C.rules.gutsHPPerRank) *( t/100 +1)),
             sp: Math.floor((S.baseSP + ma + sg) *(y/100 +1) ) 
            };
  }

  var prev=null;
  var deficit={hp:0,sp:0};   // how far below zero a value was pushed by a max drop, so a later rise can give it back
  // HP and SP can go above their max (spells and items that overheal) but never below zero.
  // To keep a cap for one of them, set rules.allowOverMax in config.js, e.g. { hp: true, sp: false }.
  function canExceedMax(kind){ var o=C.rules.allowOverMax; return o===undefined ? true : !!o[kind]; }
  // When max HP / SP changes (level up, stats, boosts, gym, Guts, base values), current HP / SP moves by
  // the same amount, so the damage you have taken stays the same. Set rules.currentFollowsMax to false
  // to switch this off (then only a full bar stays full).
  var followsMax = C.rules.currentFollowsMax !== false;
  function followMax(kind,key,newMax){
    var oldMax=prev[kind];
    if(newMax===oldMax) return;
    if(followsMax){
      var raw=S[key]-deficit[kind]+(newMax-oldMax);
      deficit[kind]=raw<0?-raw:0;
      S[key]=Math.max(0,raw);
    } else if(S[key]===oldMax){ S[key]=newMax; }
  }
  function clampV(){
    var c=calc();
    if(S.hpCur===null||isNaN(S.hpCur)) S.hpCur=c.hp;
    if(S.spCur===null||isNaN(S.spCur)) S.spCur=c.sp;
    if(prev){ followMax('hp','hpCur',c.hp); followMax('sp','spCur',c.sp); }
    S.hpCur=Math.max(0,S.hpCur); S.spCur=Math.max(0,S.spCur);
    if(!canExceedMax('hp')) S.hpCur=Math.min(S.hpCur,c.hp);
    if(!canExceedMax('sp')) S.spCur=Math.min(S.spCur,c.sp);
    prev={hp:c.hp,sp:c.sp};
  }
  function say(t){ $('msg').textContent=t; }

  /* ---------- fit a rectangle (w x h) onto four corner points: tl, tr, bl, br ---------- */
  function quadMatrix(w,h,pts){
    var src=[[0,0],[w,0],[0,h],[w,h]], A=[], B=[];
    for(var i=0;i<4;i++){
      var x=src[i][0], y=src[i][1], X=pts[i][0], Y=pts[i][1];
      A.push([x,y,1,0,0,0,-x*X,-y*X]); B.push(X);
      A.push([0,0,0,x,y,1,-x*Y,-y*Y]); B.push(Y);
    }
    for(var c=0;c<8;c++){                       // Gaussian elimination
      var m=c; for(var r=c+1;r<8;r++) if(Math.abs(A[r][c])>Math.abs(A[m][c])) m=r;
      var t=A[c]; A[c]=A[m]; A[m]=t; var tb=B[c]; B[c]=B[m]; B[m]=tb;
      for(var r2=c+1;r2<8;r2++){ var f=A[r2][c]/A[c][c]; for(var k=c;k<8;k++) A[r2][k]-=f*A[c][k]; B[r2]-=f*B[c]; }
    }
    var v=[]; for(var r3=7;r3>=0;r3--){ var sum=B[r3]; for(var k2=r3+1;k2<8;k2++) sum-=A[r3][k2]*v[k2]; v[r3]=sum/A[r3][r3]; }
    // v = a,b,c,d,e,f,g,h  ->  CSS matrix3d (column-major)
    return [v[0],v[3],0,v[6], v[1],v[4],0,v[7], 0,0,1,0, v[2],v[5],0,1];
  }

  /* ---------- place fields from config.positions ---------- */
  function place(el,p){
    el.style.left=p.x+'px'; el.style.top=p.y+'px'; el.style.width=p.w+'px'; el.style.height=p.h+'px';
    if(p.r) el.style.transform='rotate('+p.r+'deg)';
  }
  document.querySelectorAll('[data-pos]').forEach(function(el){
    var p=C.positions[el.getAttribute('data-pos')]; if(!p) return;
    if(p.tl&&p.br){   // frame given by all four corners: fitted with perspective so it matches exactly
      var w4=Math.hypot(p.tr[0]-p.tl[0],p.tr[1]-p.tl[1]), h4=Math.hypot(p.bl[0]-p.tl[0],p.bl[1]-p.tl[1]);
      var H=quadMatrix(w4,h4,[p.tl,p.tr,p.bl,p.br]);
      el.style.left='0'; el.style.top='0'; el.style.width=w4+'px'; el.style.height=h4+'px';
      el.style.transform='matrix3d('+H.join(',')+')';
    } else if(p.tl){   // slanted frame given by three corners
      var w=Math.hypot(p.tr[0]-p.tl[0],p.tr[1]-p.tl[1]), h=Math.hypot(p.bl[0]-p.tl[0],p.bl[1]-p.tl[1]);
      var a=(p.tr[0]-p.tl[0])/w, b=(p.tr[1]-p.tl[1])/w, c=(p.bl[0]-p.tl[0])/h, d=(p.bl[1]-p.tl[1])/h;
      el.style.left='0'; el.style.top='0'; el.style.width=w+'px'; el.style.height=h+'px';
      el.style.transform='matrix('+a+','+b+','+c+','+d+','+p.tl[0]+','+p.tl[1]+')';
    } else place(el,p);
  });

  /* ---------- build the repeated pieces from config ---------- */
  var h='';
  AFFS.forEach(function(a){
    h+='<div class="f" style="left:'+a.x+'px;top:'+a.y+'px;width:'+C.affinityBoxSize.w+'px;height:'+C.affinityBoxSize.h+'px;transform:rotate('+a.r+'deg)"><button type="button" class="cell aff-btn" data-aff="'+a.key+'" aria-label="'+a.label+' affinity"></button></div>';
  });
  $('affs').innerHTML=h;
  h='';
  STATS.forEach(function(s){
    h+='<div class="f bar" data-stat="'+s.key+'" style="left:'+s.x+'px;top:'+s.y+'px;width:'+s.w+'px;height:'+s.h+'px;transform:rotate('+s.r+'deg)"><button type="button" data-d="-1" aria-label="Lower '+s.label+'">−</button><output aria-live="polite" aria-label="'+s.label+'"></output><button type="button" data-d="1" aria-label="Raise '+s.label+'">+</button></div>';
  });
  // Coloured bars that grow with each stat. They are drawn first so the +/- buttons and number sit on top.
  var fh='', inset=(C.rules.statBarInset!==undefined?C.rules.statBarInset:5), barMax=C.rules.statBarMax||40;
  STATS.forEach(function(s){
    if(!s.fill) return;
    var f=s.fill;
    fh+='<div class="f statfill" style="left:'+(f.x)+'px;top:'+(f.y)+'px;width:'+f.w+'px;height:'+f.h+'px;transform:rotate('+f.r+'deg);--tick:'+(5/barMax*100)+'%;--inset:'+inset+'px">'+
        '<div class="statfill-in" data-fill="'+s.key+'" style="left:'+inset+'px;top:'+inset+'px;height:'+(f.h-inset*2)+'px;max-width:'+(f.w-inset*2)+'px;background:'+(s.color||'#888')+'"></div></div>';
  });
  $('bars').innerHTML=fh+h;
  h='';
  ROWS.forEach(function(r,i){ COLS.forEach(function(c){
    h+='<div class="f" style="left:'+c.x+'px;top:'+(r[0]+2)+'px;width:'+c.w+'px;height:'+(r[1]-4)+'px"><textarea class="'+(c.style||'')+'" data-sk="'+i+'.'+c.field+'" aria-label="Skill '+(i+1)+' '+c.label+'" spellcheck="false"></textarea></div>';
  }); });
  $('skills').innerHTML=h;

  /* ---------- shrink long numbers (like 5,000,000) so they fit their box ---------- */
  function fitBox(el){
    el.style.fontSize='';                                   // start from the size set in style.css
    var base=parseFloat(getComputedStyle(el).fontSize), len=el.value.length;
    if(!len||!el.clientWidth) return;
    var avail=el.clientWidth-10;                            // minus the box's inner padding
    var needed=Math.floor(avail/(0.6*len));                 // each character is about 0.6 of the font size wide
    if(needed<base) el.style.fontSize=Math.max(10,needed)+'px';
  }

  /* ---------- draw everything from the current data ---------- */
  function render(){
    clampV(); var c=calc();
    if(document.activeElement!==$('lvIn')) $('lvIn').value=S.level;
    if(document.activeElement!==$('expIn')) $('expIn').value=fmt(S.exp);
    $('expNext').value=S.level<MAXLV?fmt(T[S.level]):'MAX';
    fitBox($('expNext')); fitBox($('expIn'));
    $('hpMax').textContent=c.hp; $('spMax').textContent=c.sp;
    if(document.activeElement!==$('hpCur')) $('hpCur').value=S.hpCur;
    if(document.activeElement!==$('spCur')) $('spCur').value=S.spCur;
    STATS.forEach(function(s){
      var el=document.querySelector('[data-stat="'+s.key+'"]');
      el.querySelector('output').textContent=S.stats[s.key];
      el.querySelector('[data-d="-1"]').disabled=S.stats[s.key]<=C.rules.startingStats;
      var fillEl=document.querySelector('[data-fill="'+s.key+'"]');
      if(fillEl&&s.fill){ var inner=s.fill.w-inset*2; fillEl.style.width=Math.max(0,Math.min(1,S.stats[s.key]/barMax))*inner+'px'; }
    });
    AFFS.forEach(function(a){
      var b=document.querySelector('[data-aff="'+a.key+'"]'), st=stateFor(S.aff[a.key]);
      b.textContent=st.code; b.style.color=st.color||''; b.title=a.label+': '+st.name+' (click to change)';
    });
    var vis=$('visage'), im=vis.querySelector('img');
    if(S.visage){ if(!im){ im=document.createElement('img'); im.alt="Persona's picture"; vis.insertBefore(im,vis.firstChild); } if(im.getAttribute('src')!==S.visage) im.src=S.visage; vis.classList.add('has'); }
    else { if(im) im.remove(); vis.classList.remove('has'); }
    if(document.activeElement!==$('baseHP')) $('baseHP').value=S.baseHP;
    if(document.activeElement!==$('baseSP')) $('baseSP').value=S.baseSP;
    $('guts').value=S.social[GUTS]||0;
    if(document.activeElement!==$('hpBoost')) $('hpBoost').value=S.social[HPBOOST]||0;
    if(document.activeElement!==$('spBoost')) $('spBoost').value=S.social[SPBOOST]||0;
    $('gym').value=S.social[GYMBONUS]||0;
    $('hpHow').innerHTML='<span class="hp-t">HP '+c.hp+'</span> = base '+S.baseHP+' + EN '+S.stats.EN+' + (⌊EN ÷ 5⌋ × level = '+c.hg+')'+(c.g?' + Guts '+(c.g*C.rules.gutsHPPerRank):'');
    $('spHow').innerHTML='<span class="sp-t">SP '+c.sp+'</span> = base '+S.baseSP+' + MA '+S.stats.MA+' + (⌊MA ÷ 5⌋ × half level, rounded down = '+c.sg+')';
    SOCIAL.forEach(function(n){ var i=document.querySelector('[data-soc="'+n+'"]'); if(i&&document.activeElement!==i) i.value=S.social[n]; });
    var rows=document.querySelectorAll('#tbl .r'); for(var i=0;i<rows.length;i++) rows[i].classList.toggle('cur',i+1===S.level);
    save();
  }

  /* ---------- level and EXP ---------- */
  function statGrowthNotice(){
    var values=[];
    STATS.forEach(function(s){
      var value=S.statGrowth[s.key];
      if(value!==undefined&&String(value).trim()) values.push(s.label+': '+value);
    });
    return values.length?' Stat growth: '+values.join(', ')+'.':'';
  }
  function setExp(total,announce){
    var old=S.level; S.exp=Math.max(0,total); S.level=levelFor(S.exp);
    if(announce&&S.level>old) say('Level up! You are now level '+S.level+'. Roll 2d10 for two random stat points and pick one more stat yourself.'+statGrowthNotice());
    else if(S.level<old) say('Level changed to '+S.level+'.'); else say('');
  }
  function setLevel(l){ var old=S.level; l=num(l,1,MAXLV); if(l===old) return; S.level=l; S.exp=T[l-1]; say('Level set to '+l+'. EXP moved to '+fmt(S.exp)+', the minimum for this level.'+(l>old?statGrowthNotice():'')); }
  $('lvIn').addEventListener('change',function(){ setLevel(this.value); render(); });
  // The EXP box shows commas (1,234,567). Commas are added as you type, and the cursor stays where you were.
  function digitsOnly(t){ return String(t).replace(/\D/g,''); }
  $('expIn').addEventListener('input',function(){
    var el=this, pos=el.selectionStart;
    var digitsBefore=digitsOnly(el.value.slice(0,pos)).length;
    var digits=digitsOnly(el.value).replace(/^0+(?=\d)/,'');
    var out=digits.replace(/\B(?=(\d{3})+(?!\d))/g,',');
    el.value=out;
    var p=0,count=0; while(p<out.length&&count<digitsBefore){ if(/\d/.test(out.charAt(p))) count++; p++; }
    try{ el.setSelectionRange(p,p); }catch(e){}
    fitBox(el);
  });
  $('expIn').addEventListener('change',function(){ setExp(num(digitsOnly(this.value),0),true); render(); });
  $('gainBtn').addEventListener('click',function(){ var g=num($('gain').value,0); if(!g){ say('Enter an amount of EXP to add.'); return; } $('gain').value=''; setExp(S.exp+g,true); render(); });
  $('gain').addEventListener('keydown',function(e){ if(e.key==='Enter') $('gainBtn').click(); });

  /* ---------- HP and SP ---------- */
  [['hp','hpCur'],['sp','spCur']].forEach(function(p){
    var box=document.querySelector('[data-v="'+p[0]+'"]'), hh='';
    [-10,-5,-1,1,5,10].forEach(function(d){ hh+='<button type="button" class="b" data-d="'+d+'">'+(d>0?'+':'−')+Math.abs(d)+'</button>'; });
    box.innerHTML=hh;
    box.addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; deficit[p[0]]=0; S[p[1]]+=parseInt(b.getAttribute('data-d'),10); render(); });
    $(p[1]).addEventListener('input',function(){ S[p[1]]=num(this.value,0); deficit[p[0]]=0; clampV(); save(); });
    $(p[1]).addEventListener('blur',render);
  });
  $('rest').addEventListener('click',function(){ var c=calc(); deficit.hp=0; deficit.sp=0; S.hpCur=c.hp; S.spCur=c.sp; render(); });
  $('baseHP').addEventListener('input',function(){ S.baseHP=num(this.value,0); render(); });
  $('baseSP').addEventListener('input',function(){ S.baseSP=num(this.value,0); render(); });
  $('hpBoost').addEventListener('input',function(){ if(this.value!=='') S.social[HPBOOST]=num(this.value,-100,100); render(); });
  $('spBoost').addEventListener('input',function(){ if(this.value!=='') S.social[SPBOOST]=num(this.value,-100,100); render(); });
  [['hpBoost',HPBOOST],['spBoost',SPBOOST]].forEach(function(p){
    $(p[0]).addEventListener('blur',function(){ if(this.value==='') S.social[p[1]]=0; render(); });
  });
  $('gym').addEventListener('input',function(){ S.social[GYMBONUS]=num(this.value,0,100); render(); });
  var gs=''; for(var g=0;g<=MAXSOC;g++) gs+='<option>'+g+'</option>'; $('guts').innerHTML=gs;
  $('guts').addEventListener('change',function(){ S.social[GUTS]=num(this.value,0,MAXSOC); render(); });
  $('affHelp').textContent='Click an affinity box on the sheet to cycle: '+STATES.filter(function(s){return s.code;}).map(function(s){return s.code+' '+s.name.toLowerCase();}).join(', ')+'.';

  /* ---------- stats, affinities, skills ---------- */
  $('bars').addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; var k=b.closest('[data-stat]').getAttribute('data-stat');
    S.stats[k]=Math.max(C.rules.startingStats,S.stats[k]+parseInt(b.getAttribute('data-d'),10)); render(); });
  $('affs').addEventListener('click',function(e){ var b=e.target.closest('[data-aff]'); if(!b) return; var k=b.getAttribute('data-aff');
    var cur=stateFor(S.aff[k]), i=STATES.indexOf(cur); S.aff[k]=STATES[(i+1)%STATES.length].code; render(); });
  document.querySelectorAll('[data-sk]').forEach(function(t){
    var p=t.getAttribute('data-sk').split('.'); t.value=S.skills[+p[0]][p[1]]||'';
    t.addEventListener('input',function(){ S.skills[+p[0]][p[1]]=t.value; save(); });
  });

  /* ---------- plain text fields, social stats, EXP table ---------- */
  document.querySelectorAll('[data-k]').forEach(function(el){
    el.value=get(el.getAttribute('data-k'))||''; el.addEventListener('input',function(){ set(el.getAttribute('data-k'),el.value); save(); });
  });
  var sh=''; SOCIAL.forEach(function(n){ sh+='<div class="sc"><b>'+n+'</b><input type="number" min="0" max="'+MAXSOC+'" inputmode="numeric" data-soc="'+n+'" aria-label="'+n+' rank"></div>'; });
  $('social').innerHTML=sh;
  var gh=''; STATS.forEach(function(s){ gh+='<div><label for="growth-'+s.key+'">'+s.label+'</label><input id="growth-'+s.key+'" type="text" data-growth="'+s.key+'" aria-label="'+s.label+' growth value"></div>'; });
  $('statGrowth').innerHTML=gh;
  $('statGrowth').addEventListener('input',function(e){
    var key=e.target.getAttribute('data-growth');
    if(!key) return;
    S.statGrowth[key]=e.target.value;
    save();
  });
  STATS.forEach(function(s){ $('growth-'+s.key).value=S.statGrowth[s.key]===undefined?'':S.statGrowth[s.key]; });
  $('socLab').textContent='Social stats (rank 0 to '+MAXSOC+', +'+SOCBONUS+' to checks per rank)';
  $('social').addEventListener('input',function(e){ var n=e.target.getAttribute('data-soc'); if(!n) return; S.social[n]=num(e.target.value,0,MAXSOC); render(); });
  var th=''; T.forEach(function(v,i){ th+='<div class="r"><b>Lv '+(i+1)+'</b><span>'+fmt(v)+'</span></div>'; }); $('tbl').innerHTML=th;

  /* ---------- picture upload (resized so it stays small) ---------- */
  var inp=$('visage').querySelector('input[type=file]');
  inp.addEventListener('change',function(){
    var f=inp.files&&inp.files[0]; if(!f) return; var rd=new FileReader();
    rd.onload=function(){ var img=new Image(); img.onload=function(){
      var m=520, k=Math.min(1,m/Math.max(img.width,img.height)), cv=document.createElement('canvas');
      cv.width=Math.round(img.width*k); cv.height=Math.round(img.height*k); cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      S.visage=cv.toDataURL('image/jpeg',0.82); render(); }; img.src=rd.result; };
    rd.readAsDataURL(f); inp.value='';
  });
  $('visRm').addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); S.visage=''; render(); });

  /* ---------- theme button and reset ---------- */
  function applyTheme(t){ if(t) document.documentElement.setAttribute('data-theme',t); }
  try{ applyTheme(localStorage.getItem('persona-sheet-theme')); }catch(e){}
  $('themeBtn').addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme');
    if(!cur) cur=(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';
    var n=cur==='dark'?'light':'dark'; applyTheme(n); try{ localStorage.setItem('persona-sheet-theme',n); }catch(e){}
  });
  var armed=false, timer=null;
  $('reset').addEventListener('click',function(){
    if(!armed){ armed=true; this.textContent='Click again to erase this sheet'; timer=setTimeout(function(){ armed=false; $('reset').textContent='Reset sheet'; },4000); return; }
    clearTimeout(timer); armed=false; this.textContent='Reset sheet'; S=fresh(); prev=null; deficit.hp=0; deficit.sp=0;
    document.querySelectorAll('[data-k]').forEach(function(el){ el.value=''; });
    document.querySelectorAll('[data-sk]').forEach(function(t){ t.value=''; });
    say('Sheet cleared.'); render();
  });

  /* ---------- artwork + scaling to the screen ---------- */
  var fit=$('fit'), sheet=$('sheet');
  document.title=C.title;
  sheet.style.width=W0+'px'; sheet.style.height=H0+'px';
  sheet.style.backgroundImage='url("'+C.background+'")'; sheet.style.backgroundSize=W0+'px '+H0+'px';
  function rescale(){ var k=Math.min(1,fit.clientWidth/W0); sheet.style.transform='scale('+k+')'; fit.style.height=Math.round(H0*k)+'px'; }
  window.addEventListener('resize',rescale);
  if(window.ResizeObserver) new ResizeObserver(rescale).observe(fit);
  if(/[?&]debug/.test(location.search)) document.body.classList.add('debug');   // add ?debug to the address to see field outlines

  S.level=num(S.level,1,MAXLV);
  rescale(); render();
})();
