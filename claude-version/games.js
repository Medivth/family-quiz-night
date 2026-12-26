/* Party games for the quiz page: charades, a drawing game and three-player chess. */
{
/* ---------- three-player chess rules ----------
   The board is a hexagon of six 4 x 4 blocks, q = 0 to 5, one at each corner. Inside a block a square is (i, j), 0 to 3,
   counted from the corner; (3, 3) touches the centre. Player p sits along the side shared by blocks 2p and 2p+1. */
const id=(q,i,j)=>q*16+i*4+j,cell=n=>[n>>4,n>>2&3,n&3];
const pI=0,mI=1,pJ=2,mJ=3;                        /* directions: +i, -i, +j, -j */
const UP=[mJ,pJ,pI,mI],DOWN=[pJ,mJ,mI,pI];        /* how directions turn when crossing into block q+1, or q-1 */
/* one step; returns [square, turn], where turn re-aims any direction for the new block, or null at the edge */
function step(n,d){
  const [q,i,j]=cell(n);
  if(d===pI)return i<3?[id(q,i+1,j),null]:[id((q+1)%6,j,3),UP];
  if(d===pJ)return j<3?[id(q,i,j+1),null]:[id((q+5)%6,3,i),DOWN];
  if(d===mI)return i>0?[id(q,i-1,j),null]:null;
  return j>0?[id(q,i,j-1),null]:null;
}
const aim=(t,d)=>t?t[d]:d;
/* a diagonal step is one step each way; only at the centre do the two orders lead to different squares */
function diag(n,a,b){
  const out=[];
  for(const [x,y,flip] of [[a,b,0],[b,a,1]]){
    const s=step(n,x);if(!s)continue;const y1=aim(s[1],y),x1=aim(s[1],x),r=step(s[0],y1);if(!r)continue;
    const x2=aim(r[1],x1),y2=aim(r[1],y1),o=flip?[r[0],y2,x2]:[r[0],x2,y2];
    if(!out.some(k=>k[0]===o[0]))out.push(o);
  }
  return out;
}
const DIAG=[[pI,pJ],[pI,mJ],[mI,pJ],[mI,mJ]];
const home=n=>n>>5;                               /* whose side of the board a square is on */
const rank=n=>{const [q,i,j]=cell(n);return q%2?i:j},file=n=>{const [q,i,j]=cell(n);return q%2?7-j:i};
const at=(p,f,r)=>f<4?id(2*p,f,r):id(2*p+1,r,7-f);
/* lines a sliding piece can travel, worked out once for each square */
const ROOK=[],BISH=[],KNIGHT=[],KING=[];
for(let n=0;n<96;n++){
  ROOK[n]=[pI,mI,pJ,mJ].map(d=>{const l=[];let c=n,s;while((s=step(c,d))&&s[0]!==n&&l.length<12){l.push(s[0]);d=aim(s[1],d);c=s[0]}return l}).filter(l=>l.length);
  BISH[n]=[];
  const run=(c,a,b,l)=>{const s=diag(c,a,b).filter(o=>o[0]!==n&&!l.includes(o[0]));if(!s.length||l.length>12){if(l.length)BISH[n].push(l);return}for(const o of s)run(o[0],o[1],o[2],[...l,o[0]])};
  for(const [a,b] of DIAG)run(n,a,b,[]);
  const k=new Set(),go=(c,ds)=>{if(!ds.length){k.add(c);return}const s=step(c,ds[0]);if(s)go(s[0],ds.slice(1).map(d=>aim(s[1],d)))};
  for(const a of [pI,mI])for(const b of [pJ,mJ])for(const w of [[a,a,b],[a,b,a],[b,a,a],[b,b,a],[b,a,b],[a,b,b]])go(n,w);
  k.delete(n);KNIGHT[n]=[...k];
  KING[n]=[...new Set([...ROOK[n].map(l=>l[0]),...BISH[n].map(l=>l[0])])];
}
const forward=(p,n)=>{const odd=(n>>4)%2;return home(n)===p?(odd?pI:pJ):(odd?mI:mJ)};
function pawnHits(p,n){const f=forward(p,n),side=f===pI||f===mI?[pJ,mJ]:[pI,mI];return [...new Set(side.flatMap(s=>diag(n,f,s).map(o=>o[0])))]}
/* a piece is [player, kind, moved]; kinds are p n b r q k */
function setup(){
  const b=Array(96).fill(null);
  for(let p=0;p<3;p++)[...'rnbqkbnr'].forEach((k,f)=>{b[at(p,f,0)]=[p,k,0];b[at(p,f,1)]=[p,'p',0]});
  return{b,t:0,out:[],last:null,note:'',over:null,taken:[]};
}
const slide=(b,ls)=>ls.flatMap(l=>{const o=[];for(const c of l){o.push(c);if(b[c])break}return o});
function reach(b,n){
  const [p,k]=b[n];
  return k==='p'?pawnHits(p,n):k==='n'?KNIGHT[n]:k==='k'?KING[n]:[...(k!=='b'?slide(b,ROOK[n]):[]),...(k!=='r'?slide(b,BISH[n]):[])];
}
const attacked=(g,b,n,p)=>b.some((x,i)=>x&&x[0]!==p&&!g.out.includes(x[0])&&reach(b,i).includes(n));
const kingOf=(b,p)=>b.findIndex(x=>x&&x[0]===p&&x[1]==='k');
const inCheck=(g,p=g.t,b=g.b)=>attacked(g,b,kingOf(b,p),p);
function after(b,m){
  const c=b.slice(),[p,k]=c[m.a];c[m.z]=[p,m.up?'q':k,1];c[m.a]=null;
  if(m.rook){c[m.rook[1]]=[p,'r',1];c[m.rook[0]]=null}
  return c;
}
function moves(g,n){
  const b=g.b,x=b[n];if(!x||x[0]!==g.t||g.over)return[];
  const [p,k,moved]=x,o=[],free=c=>!b[c],foe=c=>b[c]&&b[c][0]!==p&&!(b[c][1]==='k'&&!g.out.includes(b[c][0]));
  if(k==='p'){
    const s=step(n,forward(p,n));
    if(s&&free(s[0])){o.push({a:n,z:s[0]});if(!moved&&rank(n)===1&&home(n)===p){const s2=step(s[0],forward(p,s[0]));if(s2&&free(s2[0]))o.push({a:n,z:s2[0]})}}
    for(const c of pawnHits(p,n))if(foe(c))o.push({a:n,z:c});
    for(const m of o)if(home(m.z)!==p&&rank(m.z)===0)m.up=1;
  }else{
    for(const c of new Set(reach(b,n)))if(free(c)||foe(c))o.push({a:n,z:c});
    if(k==='k'&&!moved&&n===at(p,4,0)&&!attacked(g,b,n,p))for(const [rf,kf,df] of [[7,6,5],[0,2,3]]){
      const r=at(p,rf,0),between=rf===7?[5,6]:[1,2,3];
      if(b[r]&&b[r][0]===p&&b[r][1]==='r'&&!b[r][2]&&between.every(f=>free(at(p,f,0)))&&!attacked(g,b,at(p,df,0),p))o.push({a:n,z:at(p,kf,0),rook:[r,at(p,df,0)]});
    }
  }
  return o.filter(m=>!attacked(g,after(b,m),k==='k'?m.z:kingOf(b,p),p));
}
const any=g=>g.b.some((x,n)=>x&&x[0]===g.t&&moves(g,n).length);
const NAMES=['White','Red','Black'];
const left=g=>[0,1,2].filter(p=>!g.out.includes(p));
/* move play on to the next player clockwise, dealing with checkmate, no moves and the end of the game */
function pass(g,who){
  g.note='';const nm=p=>who?.[p]||NAMES[p];
  for(let i=0;i<9;i++){
    const on=left(g);if(on.length===1){g.over={win:on[0]};return g}
    if(g.b.every(x=>!x||x[1]==='k'||g.out.includes(x[0]))){g.over={why:'Only kings are left'};return g}
    do g.t=(g.t+2)%3;while(g.out.includes(g.t));
    if(any(g)){if(inCheck(g))g.note+=nm(g.t)+' is in check. ';return g}
    if(inCheck(g)){g.out.push(g.t);g.note+='Checkmate! '+nm(g.t)+' is out. '}
    else if(on.length===2){g.over={why:nm(g.t)+' has no legal move'};return g}
    else g.note+=nm(g.t)+' has no legal move and misses a turn. ';
  }
  g.over={why:'Nobody can move'};return g;
}
function play(g,m,who){
  const c=structuredClone(g),t=c.b[m.z];if(t)c.taken.push([c.t,t[0],t[1]]);
  c.b=after(c.b,m);c.last=[m.a,m.z];return pass(c,who);
}
const RULES={id,cell,step,home,rank,file,at,ROOK,BISH,KNIGHT,KING,setup,moves,play,inCheck,left,kingOf,pass};
if(typeof module!=='undefined')module.exports=RULES;

/* ---------- words ---------- */
const W=s=>s.split('|');
const WORDS={
 act:{
  k:W('Brushing your teeth|A monkey|Riding a horse|Building a sandcastle|A robot|Eating spaghetti|A penguin|Flying a kite|A pirate|Swimming|A superhero|Baking a cake|A crocodile|Playing the drums|Walking a dog|An astronaut|A sleepy lion|Throwing a snowball|A ballet dancer|Fishing|A wizard|Climbing a ladder|A kangaroo|Blowing out candles|Frozen|The Lion King|Opening a present|A zombie|Washing your hair|A snake|Driving a bus|A chicken laying an egg|Skipping with a rope|Being very cold|Catching a butterfly|A magician'),
  t:W('Taking a selfie|A goalkeeper saving a penalty|Harry Potter|A strict teacher|Riding a rollercoaster|Star Wars|Losing your phone|A chef on a TV show|Spider-Man|Bowling a strike|A weather presenter|Walking on the Moon|Jurassic Park|Stuck in a lift|Playing video games|A tightrope walker|The Hunger Games|Popping a balloon|Trying not to laugh|A football referee|Finding Nemo|Surfing|A haunted house|Being chased by a wasp|Toy Story|Putting up a tent|A detective|Late for school|Shrek|A lifeguard|Learning to skateboard|The Titanic|Texting while walking|Sneaking downstairs at midnight|Charlie and the Chocolate Factory|A mime in a box'),
  g:W('Assembling flat-pack furniture|A job interview|The Great British Bake Off|Parallel parking|Jaws|Finding a parking space|Dirty Dancing|A nervous best man giving a speech|Putting out the bins in the rain|Pride and Prejudice|Trying to fold a fitted sheet|The Italian Job|Being on a video call while muted|Mission: Impossible|Airport security|Doctor Who|Dancing like nobody is watching|The Sound of Music|Assembling a barbecue|Romeo and Juliet|Pretending to like a present|Titanic|A yoga class|Losing the TV remote|Strictly Come Dancing|Waiting on hold|Sherlock Holmes|Back to the Future|Stepping on a piece of Lego|A wine tasting|Les Misérables|Running for a train|The Hound of the Baskervilles|Teaching a teenager to drive|Mamma Mia!|Changing a duvet cover')},
 draw:{
  k:W('Snowman|Cat|Ice cream|Rainbow|Rocket|Castle|Spider|Birthday cake|Banana|Umbrella|Tractor|Octopus|Pizza|Crown|Butterfly|Bicycle|Snail|Treasure chest|Dragon|Lighthouse|Sandwich|Robot|Whale|Cactus|Sunglasses|Tent|Giraffe|Jellyfish|Volcano|Guitar|Football|Hedgehog|Pirate ship|Caterpillar|Igloo|Dinosaur'),
  t:W('Skateboard|Haunted house|Unicorn|Traffic jam|Trampoline|Desert island|Vampire|Rollercoaster|Astronaut|Scarecrow|Beehive|Submarine|Headphones|Hot-air balloon|Mermaid|Waterfall|Escalator|Fire engine|Werewolf|Windmill|Penalty shoot-out|Sleepover|Popcorn|Parachute|Magnet|Time machine|Eiffel Tower|Maze|Alien|Swimming pool|Lightning|Detective|Ninja|Bunk bed|Chess|Homework'),
  g:W('Midlife crisis|Speed limit|Stonehenge|Deadline|Black hole|Escape room|Inflation|Leaning Tower of Pisa|Mortgage|Jet lag|Family tree|Couch potato|Bermuda Triangle|Cold feet|Piggy bank|Blind date|Loch Ness Monster|Rush hour|Crocodile tears|Elephant in the room|Marathon|Spilling the beans|Global warming|Storm in a teacup|Brainstorm|Butterflies in your stomach|Night owl|Allotment|Pub quiz|Car boot sale|Sleepwalking|Heatwave|Raining cats and dogs|Internet|Gravity|Hitchhiker')}
};

/* ---------- pages ---------- */
if(typeof window!=='undefined'){
const KEY='familyquiz-games',COL={act:'#7440a8',draw:'#0b7a80'},TITLE={charades:'Charades',draw:'Draw it',chess:'Three-player chess'};
const T0=()=>({opt:{act:{secs:60,rounds:1,how:'card'},draw:{secs:90,rounds:1,how:'card'},as:'teams',tm:{}},act:null,draw:null,used:[],chess:null,hist:[],who:null,turn:true,sel:null});
let S=T0(),X=null,view='',root=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.opt)S={...T0(),...s,opt:{...T0().opt,...s.opt}}}catch(e){}
const esc=s=>X.esc(s),$=s=>root.querySelector(s);
const B=(d,t,c='',x='')=>`<button class="${c}" data-g="${d}" ${x}>${t}</button>`;

/* piece shapes on a 40 x 40 board */
const PIECE={p:'M20 7a6 6 0 0 1 4 10.500c1 5 4 7 4 13.500H12c0-6.500 3-8.500 4-13.500A6 6 0 0 1 20 7zM10 32h20v4H10z',r:'M10 7h5v4h3V7h4v4h3V7h5v9l-4 3v9l3 3H11l3-3v-9l-4-3zM9 32h22v4H9z',n:'M12 31c0-7 6-9 5-14-2 2-5 3-7 3l-2-4c3-4 5-9 10-11l1-3 3 3c8 2 10 12 9 26zM9 32h22v4H9z',b:'M20 3a2.500 2.500 0 0 1 1.500 4.500C27 12 29 16 29 20c0 4-3 6-5 7l2 4H14l2-4c-2-1-5-3-5-7 0-4 2-8 7.500-12.500A2.500 2.500 0 0 1 20 3zM9 32h22v4H9z',q:'M7 11l6 8 2-13 5 12 5-12 2 13 6-8-4 20H11zM9 32h22v4H9z',k:'M18 2h4v3h3v4h-3v4c8-2 12 3 10 9-1 4-4 5-5 9H13c-1-4-4-5-5-9-2-6 2-11 10-9V9h-3V5h3zM9 32h22v4H9z'};
const KN={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'},FILL=[['#fff','#22252c'],['#d3202f','#4a0610'],['#22252c','#f4f4f2']];
const piece=(x,cx,cy,s,out)=>`<path d="${PIECE[x[1]]}" transform="translate(${(cx-20*s).toFixed(1)} ${(cy-20*s).toFixed(1)}) scale(${s})" fill="${out?'#a4a6ab':FILL[x[0]][0]}" stroke="${out?'#6d7078':FILL[x[0]][1]}" stroke-width="1.6" stroke-linejoin="round" pointer-events="none"/>`;
/* corner points of a square, with player "seat" at the bottom */
function shape(n,seat){
  const V=k=>{const a=(120-60*(k-2*seat))*Math.PI/180;return[300*Math.cos(a),300*Math.sin(a)]},mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const [q,i,j]=cell(n),v=V(q),mi=mid(v,V(q+1)),mj=mid(v,V(q-1));
  const P=(s,t)=>[0,1].map(k=>v[k]*(1-s)*(1-t)+mi[k]*s*(1-t)+mj[k]*(1-s)*t);
  return[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>P(a/4,b/4));
}
function board(g,seat,live){
  const ms=live&&S.sel!=null?moves(g,S.sel):[],chk=[0,1,2].filter(p=>!g.out.includes(p)&&inCheck(g,p)).map(p=>kingOf(g.b,p));
  let a='',b='';
  for(let n=0;n<96;n++){
    const s=shape(n,seat),x=g.b[n],[q,i,j]=cell(n),c=[0,1].map(k=>s.reduce((t,p)=>t+p[k],0)/4),hit=ms.find(m=>m.z===n);
    const fill=n===S.sel&&live?'#f2c230':chk.includes(n)?'#f08a8f':g.last&&g.last.includes(n)?((i+j+q)%2?'#f5e3a0':'#cdb457'):(i+j+q)%2?'#eeeae0':'#86a09b';
    const lab=`${NAMES[home(n)]} side ${'abcdefgh'[file(n)]}${rank(n)+1}${x?', '+(g.out.includes(x[0])?'out of play ':'')+NAMES[x[0]]+' '+KN[x[1]]:''}${hit?', can move here':''}`;
    a+=`<polygon points="${s.map(p=>p.map(v=>v.toFixed(1)).join()).join(' ')}" fill="${fill}" stroke="#4d5f5b" stroke-width="1"${live?` data-g="sq" data-n="${n}" tabindex="${x&&x[0]===g.t||hit?0:-1}" role="button" aria-label="${lab}"`:''}/>`;
    if(x)b+=piece(x,c[0],c[1],live?.98:.98,g.out.includes(x[0]));
    if(hit)b+=x?`<circle cx="${c[0]}" cy="${c[1]}" r="20" fill="none" stroke="#15171c" stroke-width="4" pointer-events="none"/>`:`<circle cx="${c[0]}" cy="${c[1]}" r="8" fill="#15171c" fill-opacity=".6" pointer-events="none"/>`;
  }
  return `<svg class="tri" viewBox="-306 -266 612 532" ${live?'role="group" aria-label="Chess board"':'aria-hidden="true"'}>${a}${b}</svg>`;
}

const ICON={
 act:'<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M0 150V0h42q-4 80-42 150zM200 150V0h-42q4 80 42 150z" fill="#4d2673"/><path d="M0 0h200v16q-25 16-50 0t-50 0-50 0-50 0z" fill="#e9b949"/><ellipse cx="100" cy="138" rx="56" ry="8" fill="#0003"/><g stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M100 66v34l-20 34M100 100l24 32M100 74L68 58 60 34M100 74l34 6 12-24"/></g><circle cx="100" cy="46" r="14" fill="#fff"/></svg>',
 draw:'<svg viewBox="0 0 200 150" aria-hidden="true"><rect x="26" y="14" width="138" height="110" rx="6" fill="#fff"/><path d="M42 104l28-38 20 24 16-18 30 32z" fill="none" stroke="#1d62c4" stroke-width="6" stroke-linejoin="round"/><circle cx="132" cy="44" r="12" fill="none" stroke="#ee7a1d" stroke-width="6"/><g transform="rotate(40 150 92)"><path d="M140 40h20v66h-20z" fill="#f2c230"/><path d="M150 40h10v66h-10z" fill="#d6a51b"/><path d="M140 106h20l-10 22z" fill="#f3d9b5"/><path d="M146 119h8l-4 9z" fill="#15171c"/><path d="M140 28h20v12h-20z" fill="#d3202f"/></g></svg>'};
function hub(){
  const busy=k=>S[k]&&S[k].ph!=='end'?'Continue':'Play';
  return `<h1 class="ptitle">Games</h1><div class="cards">
  <section style="--c:${COL.act}">${ICON.act}<h2>Charades</h2><p>Act out the word without talking while your team guesses. Words match the actor’s age.</p>${B('open',busy('act'),'go','data-v="charades"')}</section>
  <section style="--c:${COL.draw}">${ICON.draw}<h2>Draw it</h2><p>Sketch the word on screen before time runs out. No letters or numbers allowed.</p>${B('open',busy('draw'),'go','data-v="draw"')}</section>
  <section style="--c:#22252c">${board(setup(),0,false)}<h2>Three-player chess</h2><p>Three armies, one six-sided board. The last king standing wins.</p>${B('open',S.chess&&!S.chess.over?'Continue':'Play','go','data-v="chess"')}</section></div>`;
}

/* ---------- charades and drawing ---------- */
const kind=()=>view==='draw'?'draw':'act',P=()=>S[kind()];
const teamOf=i=>S.opt.tm[i]??i%2;
const solo=()=>S.opt.as==='solo'||X.players().length<4;
const actor=g=>g.solo?g.u[g.t%g.u.length]:(m=>m[(g.t>>1)%m.length])(g.u[g.t%2].pl);
function turns(){
  const ps=X.players(),r=S.opt[kind()].rounds;
  return solo()?ps.length*r:2*Math.max(...[0,1].map(t=>ps.filter((_,i)=>teamOf(i)===t).length))*r;
}
function word(g){
  const l=WORDS[g.k][actor(g).l]||WORDS[g.k].t;let f=l.filter(w=>!S.used.includes(g.k+w));
  if(!f.length){S.used=S.used.filter(u=>!l.some(w=>u===g.k+w));f=l.filter(w=>w!==g.w)}
  g.w=f[Math.random()*f.length|0];S.used.push(g.k+g.w);
}
function begin(){
  const k=kind(),o=S.opt[k],ps=X.players().map((p,i)=>({n:p.n.trim()||'Player '+(i+1),l:p.l,s:0,i})),so=solo();
  S[k]={k,solo:so,n:turns(),secs:o.secs,how:k==='act'&&!so?o.how:'card',t:0,ph:'ready',w:'',left:o.secs,got:[],ink:[],u:so?ps:[0,1].map(t=>({n:t?'Team B':'Team A',s:0,pl:ps.filter(p=>teamOf(p.i)===t)}))};
}
function next(g){g.t++;g.got=[];g.ink=[];g.left=g.secs;if(g.t>=g.n){g.ph='end';return}g.ph='ready'}
function partySetup(){
  const k=kind(),o=S.opt[k],ps=X.players(),so=solo(),sz=[0,1].map(t=>ps.filter((_,i)=>teamOf(i)===t).length),ok=so?ps.length>1:sz.every(n=>n>1);
  const pick=(id,opts,v)=>`<select id="g-${id}" data-o="${id}">${opts.map(([a,b])=>`<option value="${a}"${String(a)===String(v)?' selected':''}>${b}</option>`).join('')}</select>`;
  return `<section class="hero" style="--field:${COL[k]}"><div><h1>${TITLE[view]}</h1><p style="color:#fff">${k==='act'?'Act out the secret word. No talking, no sounds and no pointing at things in the room.':'Draw the secret word on this screen, or on paper. No letters, numbers or talking.'} ${so?'The first person to guess it and the '+(k==='act'?'actor':'artist')+' both score a point.':'Your own team guesses, and each word is worth a point.'}</p><div class="bar">${B('begin','Start the game','go',ok?'':'disabled')}<span>${ok?`${turns()} turns, about ${Math.max(1,Math.round(turns()*(o.secs*.7+30)/60))} minutes`:so?'You need at least two players.':'Each team needs at least two players.'}</span></div></div>${ICON[k]}</section>
  <div class="setup"><section><h2 class="sub">Players</h2>${X.roster(so?null:i=>B('team',teamOf(i)?'Team B':'Team A','',`data-i="${i}" id="g-t${i}" aria-label="In ${teamOf(i)?'Team B':'Team A'}. Swap team"`))}</section>
  <section><h2 class="sub">Options</h2><div class="grid"><label>Play as${pick('as',[['teams','Two teams'],['solo','Everyone for themselves']],so?'solo':'teams')}</label><label>Time for each turn${pick('secs',[[45,'45 seconds'],[60,'60 seconds'],[90,'90 seconds'],[120,'2 minutes']],o.secs)}</label><label>Goes each${pick('rounds',[[1,'One'],[2,'Two'],[3,'Three']],o.rounds)}</label>${k==='act'&&!so?`<label>Cards${pick('how',[['card','One word a turn, on a shared screen'],['hold','As many as you can, actor holds the phone']],o.how)}</label>`:''}</div>${ps.length<4?'<p class="note" style="margin-top:12px">Teams need four or more players.</p>':''}</section></div>`;
}
function scores(g){return `<div id="row">${g.u.map((u,i)=>`<div class="b pt${g.ph!=='end'&&(g.solo?i===g.t%g.u.length:i===g.t%2)?' now':''}"><strong>${u.s}</strong><span>${esc(u.n)}${g.solo?'':`<small>${esc(u.pl.map(p=>p.n).join(', '))}</small>`}</span></div>`).join('')}</div>`}
function partyStage(g){
  const a=esc(actor(g).n),d=g.k==='draw',up=`<p class="lead" id="up"${g.left>0?' hidden':''}>Time’s up! Last guesses.</p>`;
  switch(g.ph){
    case 'ready':return g.how==='hold'?`<h1>${a} is up</h1><p class="lead">Hold the phone so only you can see it. Act as many words as you can before time runs out.</p>${B('go','Start the clock','go')}`:`<h1>${a} is up</h1><p class="lead">Everyone else, look away! A helper can whisper the word if the reading is tricky.</p>${B('card','Show '+a+' the word','go')}`;
    case 'card':return `<p class="lead">Only ${a} should see this</p><h1>${esc(g.w)}</h1><div class="acts">${B('go',d?'Hide it and draw':'Hide it and act','go')}${B('other','Different word','no')}</div>`;
    case 'go':{
      if(g.how==='hold')return `<h1>${esc(g.w)}</h1><p class="lead">${g.got.length===1?'1 word':g.got.length+' words'} guessed</p><div class="acts">${B('hit','Got it','go')}${B('miss','Skip','no')}</div>`;
      const end=g.solo?`<p class="lead">Who guessed it?</p><div class="acts">${g.u.map((u,i)=>i===g.t%g.u.length?'':B('guess',esc(u.n),'go',`data-i="${i}"`)).join('')}${B('none','Nobody','no')}</div>`:`<div class="acts">${B('hit1','They guessed it','go')}${B('none','Nobody got it','no')}</div>`;
      return d?`${up}<canvas id="pad" aria-label="Drawing board"></canvas><div class="acts ink">${['#15171c','#d3202f','#1d62c4','#177a45','#ee7a1d','#8a4b2b'].map((c,i)=>B('ink','',(S.col||'#15171c')===c?'on':'',`style="--c:${c}" data-c="${c}" aria-label="${['Black','Red','Blue','Green','Orange','Brown'][i]}" aria-pressed="${(S.col||'#15171c')===c}"`)).join('')}${B('rub','Undo line','no')}${B('clear','Clear','no')}</div>${end}`
        :`<h1>${a} is acting</h1>${up}<p class="lead">Shout out your guesses.</p>${end}`}
    case 'done':return `<p class="lead">${g.how==='hold'?'Time’s up':'The word was'}</p><h1>${g.how==='hold'?(g.got.length===1?'1 word':g.got.length+' words')+' guessed':esc(g.w)}</h1>${g.how==='hold'&&g.got.length?`<p class="lead">${esc(g.got.join(', '))}</p>`:''}<p class="lead">${esc(g.msg)}</p>${B('next',g.t+1>=g.n?'See the result':'Next turn','go')}`;
    case 'end':{const m=Math.max(...g.u.map(u=>u.s)),w=g.u.filter(u=>u.s===m).map(u=>esc(u.n));return `<h1>${w.length===1?w[0]+' wins!':w.length===g.u.length?'It’s a draw!':w.slice(0,-1).join(', ')+' and '+w.at(-1)+' win!'}</h1><ol class="rank">${[...g.u].sort((x,y)=>y.s-x.s).map(u=>`<li><span>${esc(u.n)}</span><span>${u.s}</span></li>`).join('')}</ol><div class="acts">${B('begin','Play again','go')}${B('quit','Change the teams','no')}</div>`}
  }
  return '';
}
function party(){
  const g=P();if(!g)return partySetup();const timed=g.ph==='go';
  return `<div class="game">${scores(g)}<section id="card" style="--c:${g.ph==='end'?'#22252c':COL[g.k]};--k:#fff"><div class="bar"><span>${TITLE[view]}${g.ph==='end'?'':`, turn ${g.t+1} of ${g.n}`}</span>${timed?'<span id="secs"></span>':''}</div>${timed?'<div id="time" role="presentation"><i></i></div>':''}<div id="stage">${partyStage(g)}</div></section><div class="bar tools">${g.ph==='end'?'':S.sure?`<span>Stop this game and lose the scores?</span>${B('quit','Stop the game','main')}${B('keep','Keep playing')}`:B('ask','Stop game')}</div></div>`;
}
/* the drawing board keeps its lines as fractions of its size, so they survive a resize */
function ink(){
  const c=$('#pad'),g=P();if(!c||!g)return;const w=c.clientWidth,h=c.clientHeight,r=devicePixelRatio||1;
  if(c.width!==Math.round(w*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
  const x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);x.fillStyle='#fff';x.fillRect(0,0,w,h);x.lineCap=x.lineJoin='round';
  for(const l of g.ink){x.strokeStyle=l.c;x.lineWidth=Math.max(3,w/130);x.beginPath();l.p.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0]*w,p[1]*h));if(l.p.length===1)x.lineTo(l.p[0][0]*w+.1,l.p[0][1]*h);x.stroke()}
}
function pad(){
  const c=$('#pad'),g=P();if(!c)return;let line=null;
  const pt=e=>{const r=c.getBoundingClientRect();return[+((e.clientX-r.left)/r.width).toFixed(4),+((e.clientY-r.top)/r.height).toFixed(4)]};
  c.onpointerdown=e=>{e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch(_){}line={c:S.col||'#15171c',p:[pt(e)],id:e.pointerId};g.ink.push(line);ink()};
  c.onpointermove=e=>{if(!line||line.id!==e.pointerId)return;for(const v of e.getCoalescedEvents?.()||[e])line.p.push(pt(v));if(!line.p.length)line.p.push(pt(e));ink()};
  c.onpointerup=c.onpointercancel=()=>{line=null;save()};
  ink();
}

/* ---------- chess page ---------- */
function names(){const ps=X.players(),kids=ps.map((p,i)=>i).filter(i=>ps[i].l!=='g'),a=[...kids,...ps.map((_,i)=>i).filter(i=>!kids.includes(i))];return[0,1,2].map(i=>ps[a[i]]?.n||NAMES[i])}
const who=p=>{const n=(S.who||names())[p];return n&&n!==NAMES[p]?n:NAMES[p]};
const RULE=`<details><summary>How three-player chess works</summary><ul><li>White starts, then play goes clockwise: White, Black, Red.</li><li>Pieces move as in normal chess. Lines bend as they cross the middle. Tap a piece to see where it can go.</li><li>A bishop or queen moving diagonally through the exact centre can choose either of two ways on.</li><li>Pawns head away from their own side and become a queen when they reach an opponent’s back row.</li><li>If you are in check on your turn, you must get out of it. If you can’t, it’s checkmate and you are out.</li><li>Pieces of a player who is out turn grey. They stay as obstacles, can be captured, and no longer attack.</li><li>If you have no legal move but aren’t in check, you miss a turn. With two players left, that is a draw.</li><li>Castling is allowed. En passant is not used. The last player left wins.</li></ul></details>`;
const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
function chess(){
  const g=S.chess;
  if(!g){const n=S.who||names();return `<div class="duo">${board(setup(),0,false)}<section><h1 class="ptitle">Three-player chess</h1><p>One screen, three players. The board can turn so that whoever is moving is at the bottom.</p><div class="grid" style="margin:18px 0">${[0,2,1].map(p=>`<label>${NAMES[p]}<input id="g-w${p}" data-w="${p}" maxlength="18" value="${esc(n[p])}"></label>`).join('')}</div>${B('cstart','Start the game','main')}${RULE}</section></div>`}
  const seat=S.turn&&!g.over?g.t:0,o=g.over;
  const pts=p=>g.taken.filter(t=>t[0]===p).reduce((s,t)=>s+VAL[t[2]],0);
  return `<div class="duo">${board(g,seat,!o)}<section><h1 class="ptitle" id="cturn" tabindex="-1">${o?(o.win!=null?esc(who(o.win))+' wins!':'It’s a draw'):esc(who(g.t))+' to move'}</h1><p role="status">${esc((g.note||'')+(o?.why?o.why+'.':''))||'&nbsp;'}</p>
  <div id="row" class="side">${[0,2,1].map(p=>`<div class="b${!o&&g.t===p?' now':''}"><svg viewBox="0 0 40 40" aria-hidden="true">${piece([p,'k'],20,20,.95,g.out.includes(p))}</svg><span>${esc(who(p))}<small>${NAMES[p]}, ${g.out.includes(p)?'out':pts(p)+' points taken'}</small></span></div>`).join('')}</div>
  <div class="bar">${S.sure?`<span>${S.sure==='resign'?esc(who(g.t))+' gives up?':'Stop this game?'}</span>${B(S.sure,S.sure==='resign'?'Give up':'Stop the game','main')}${B('keep','Keep playing')}`:o?B('cnew','New game','main')+B('cundo','Undo','',S.hist.length?'':'disabled'):B('cundo','Undo','',S.hist.length?'':'disabled')+B('ask','Give up','','data-a="resign"')+B('ask','Stop game','','data-a="cnew"')}</div>
  <label class="ck"><input type="checkbox" id="g-turn"${S.turn?' checked':''}>Turn the board for each player</label>${RULE}</section></div>`;
}

/* ---------- actions ---------- */
const good=()=>X.sting(true);
const DO={
  open(b){X.go(b.dataset.v)},
  begin(){begin()},quit(){S[kind()]=null;S.sure=0},ask(b){S.sure=b.dataset.a||1},keep(){S.sure=0},
  team(b){const i=b.dataset.i;S.opt.tm[i]=teamOf(+i)?0:1},
  card(){const g=P();word(g);g.ph='card'},other(){word(P())},
  go(){const g=P();if(g.how==='hold')word(g);g.left=g.secs;g.ph='go'},
  hit(){const g=P();g.got.push(g.w);g.u[g.t%2].s++;good();word(g)},miss(){word(P())},
  hit1(){const g=P();g.u[g.t%2].s++;g.msg='A point for '+g.u[g.t%2].n+'.';g.ph='done';good()},
  guess(b){const g=P(),u=g.u[+b.dataset.i],a=actor(g);u.s++;a.s++;g.msg=`A point each for ${u.n} and ${a.n}.`;g.ph='done';good()},
  none(){const g=P();g.msg='No points this time.';g.ph='done'},
  next(){next(P())},
  ink(b){S.col=b.dataset.c},rub(){P().ink.pop()},clear(){P().ink=[]},
  cstart(){S.who=S.who||names();S.chess=setup();S.hist=[];S.sel=null},
  cnew(){S.chess=null;S.hist=[];S.sel=null;S.sure=0},
  cundo(){if(S.hist.length){S.chess=S.hist.pop();S.sel=null}},
  resign(){const g=structuredClone(S.chess);S.hist.push(S.chess);g.out.push(g.t);S.chess=pass(g,[0,1,2].map(who));S.chess.note=who(g.out.at(-1))+' gave up. '+S.chess.note;S.sel=null;S.sure=0},
  sq(b){
    const n=+b.dataset.n,g=S.chess,x=g.b[n],m=S.sel!=null&&moves(g,S.sel).find(m=>m.z===n);
    if(m){S.hist.push(g);if(S.hist.length>40)S.hist.shift();S.chess=play(g,m,[0,1,2].map(who));S.sel=null;if(S.chess.over)good()}
    else S.sel=x&&x[0]===g.t&&n!==S.sel?n:null;
  }
};
function act(b){
  const k=b.dataset.g,foc=b.id||(k==='sq'&&b.dataset.n);if(k!=='ask')S.sure=k==='keep'?0:S.sure&&['resign','cnew','quit'].includes(k)?S.sure:0;
  DO[k](b);if(k==='open')return;draw();save();
  const t=k==='sq'?root.querySelector(`[data-n="${foc}"]`):b.id?document.getElementById(b.id):$('#stage h1,#cturn');
  if(t){if(!t.matches('button,polygon'))t.tabIndex=-1;t.focus({preventScroll:true})}
}
function paint(){const g=P(),i=$('#time i');if(!g||!i)return;i.style.transform=`scaleX(${g.left/g.secs})`;$('#secs').textContent=g.left+' seconds';const u=$('#up');if(u)u.hidden=g.left>0}
function draw(){
  root.innerHTML=view==='games'?hub():view==='chess'?chess():party();
  if(view==='charades'||view==='draw'){paint();pad()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b&&!b.disabled&&root?.contains(b))act(b)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('polygon[data-g]')){e.preventDefault();act(e.target)}});
document.addEventListener('input',e=>{
  const t=e.target,o=t.dataset?.o;if(!X)return;
  if(o){if(o==='as')S.opt.as=t.value;else S.opt[kind()][o]=o==='how'?t.value:+t.value;draw();document.getElementById(t.id)?.focus()}
  else if(t.dataset?.w){S.who=S.who||names();S.who[t.dataset.w]=t.value.trim()}
  else if(t.id==='g-turn'){S.turn=t.checked;draw();document.getElementById(t.id).focus()}
  else return;
  save();
});
addEventListener('resize',()=>{if(root&&view==='draw')ink()});
setInterval(()=>{
  if(!root||document.hidden||!(view==='charades'||view==='draw'))return;const g=P();if(!g||g.ph!=='go'||g.left<=0)return;
  g.left--;paint();if(g.left===0){X.sting(false);if(g.how==='hold'){g.msg=`${g.got.length===1?'1 point':g.got.length+' points'} for ${g.u[g.t%2].n}.`;g.ph='done';draw()}}
  if(g.left%5===0)save();
},1000);
window.GAMES={views:['games','charades','draw','chess'],show(el,v,x){X=x;root=el;view=v;draw()},hide(){root=null}};
}
}
