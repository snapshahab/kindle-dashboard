// Generated from the page by the build script: do not edit here.
function disc(g,x,y,r,f){g.beginPath();g.arc(x,y,r,0,Math.PI*2,false);g.fillStyle=f;g.fill();}
function path(g,p,close){var i;g.beginPath();g.moveTo(p[0],p[1]);for(i=2;i<p.length;i+=2){g.lineTo(p[i],p[i+1]);}if(close){g.closePath();}}
function moon(g,x,y,r,p,lit,dark){
  var i,a,k=Math.cos(2*Math.PI*p),s=p<0.5?1:-1;
  disc(g,x,y,r,dark);g.beginPath();
  for(i=0;i<=40;i++){a=-Math.PI/2+Math.PI*i/40;g.lineTo(x+s*r*Math.cos(a),y+r*Math.sin(a));}
  for(i=40;i>=0;i--){a=-Math.PI/2+Math.PI*i/40;g.lineTo(x+s*k*r*Math.cos(a),y+r*Math.sin(a));}
  g.closePath();g.fillStyle=lit;g.fill();
}
function rnd(seed){var s=seed*7919%2147483647||1;return function(){s=s*16807%2147483647;return s/2147483647;};}

function heart(g,x,y,r,f){g.beginPath();g.moveTo(x,y+r);g.bezierCurveTo(x-r*1.9,y-r*0.25,x-r*0.95,y-r*1.35,x,y-r*0.45);g.bezierCurveTo(x+r*0.95,y-r*1.35,x+r*1.9,y-r*0.25,x,y+r);g.closePath();g.fillStyle=f;g.fill();}
var MOODS=[["happy","Happy",["is happy","is smiling","is having a good day"]],["excited","Excited",["is so excited","cannot sit still","has news!"]],["loved","In love",["is thinking of you","loves you","is daydreaming about you"]],["missing","Missing you",["misses you","wishes you were here","is counting the days"]],["hug","Need a hug",["needs a hug","wants a long hug","could use a cuddle"]],["call","Call me",["wants to hear your voice","says: call me!","is waiting by the phone"]],["silly","Silly",["is being silly","is up to something","is pulling faces"]],["sleepy","Sleepy",["is sleepy","is off to dreamland","can barely stay awake"]],["tired","Tired",["is worn out","had a long day","needs a break"]],["busy","Busy",["is busy","is deep in work","will text you later"]],["hungry","Hungry",["is hungry","wants biryani","is thinking about food"]],["sad","Sad",["is feeling low","needs you today","had a rough day"]],["grumpy","Grumpy",["is grumpy","is not amused","wants an apology snack"]],["sick","Unwell",["is not feeling well","is under the weather","needs soup and love"]]];
function moodOf(x){return x&&new Date().getTime()-x.at<504e5?x.m:"";}
function moodSays(x){var i,m=moodOf(x);for(i=0;i<MOODS.length;i++){if(MOODS[i][0]===m){return MOODS[i][2][Math.floor(x.at/1000)%3];}}return"";}
function face(g,x,y,u,m,fill,line,side){
  // x,y is the middle of the head; side is the outer side, where props go
  function L(p,w){var i,q=[];for(i=0;i<p.length;i+=2){q.push(x+p[i]*u,y-p[i+1]*u);}g.lineWidth=(w||2.6)*u;path(g,q);g.stroke();}
  function A(cx,cy,rad,a,b,w){g.lineWidth=(w||2.6)*u;g.beginPath();g.arc(x+cx*u,y-cy*u,rad*u,a,b,false);g.stroke();}
  function D(cx,cy,rad,c){disc(g,x+cx*u,y-cy*u,rad*u,c||line);}
  function eyes(rad,dy){D(-9,1,rad);D(9,1,rad);D(-7.6,1+(dy||1.4),rad*0.4,fill);D(10.4,1+(dy||1.4),rad*0.4,fill);}
  function smile(){A(-4,-10,4,0.1,2.6,1.8);A(4,-10,4,0.5,3,1.8);}
  function frown(w){A(0,-17,w||6,3.6,5.8,2.2);}
  function tear(cx,cy){g.fillStyle=line;g.beginPath();g.moveTo(x+cx*u,y-(cy+5)*u);g.quadraticCurveTo(x+(cx+4.4)*u,y-(cy-3)*u,x+cx*u,y-(cy-3)*u);g.quadraticCurveTo(x+(cx-4.4)*u,y-(cy-3)*u,x+cx*u,y-(cy+5)*u);g.fill();}
  function star(cx,cy,rad){var i,a,q=[];for(i=0;i<10;i++){a=-Math.PI/2+i*Math.PI/5;q.push(x+(cx+Math.cos(a)*(i%2?rad*0.42:rad))*u,y-cy*u+Math.sin(a)*(i%2?rad*0.42:rad)*u);}path(g,q,1);g.fillStyle=line;g.fill();}
  function text(s,cx,cy,size){g.fillStyle="#000";g.font="bold "+size*u+"px Georgia,Baloo,serif";g.fillText(s,x+cx*u-(side<0?size*u*0.6*s.length:0),y-cy*u);}
  var o=side*26;g.strokeStyle=line;g.fillStyle=line;
  if(m!=="hungry"||1){path(g,[x-3*u,y+6*u,x+3*u,y+6*u,x,y+9*u],1);g.fill();}
  if(m==="excited"){star(-9,1,7);star(9,1,7);g.beginPath();g.arc(x,y+11*u,5.5*u,0,Math.PI,false);g.closePath();g.fillStyle=line;g.fill();g.strokeStyle="#000";L([o,20,o+side*6,25]);L([o+side*2,10,o+side*10,11]);L([o-side*5,28,o-side*2,35]);}
  else if(m==="loved"){heart(g,x-9*u,y-1*u,5.4*u,line);heart(g,x+9*u,y-1*u,5.4*u,line);smile();}
  else if(m==="missing"){eyes(6.4,2);frown(5);disc(g,x+o*u*1.02,y-8*u,2*u,"#000");disc(g,x+(o+side*4)*u,y-15*u,3*u,"#000");heart(g,x+(o+side*9)*u,y-28*u,7*u,"#000");}
  else if(m==="hug"){eyes(7.4,2.4);A(0,-14,3,3.5,5.9,2);L([-15,13,-7,16],2);L([15,13,7,16],2);g.strokeStyle="#000";A(o+side*2,-14,6,side>0?-1:2.1,side>0?1:4.1,2);A(o+side*2,-14,11,side>0?-1:2.1,side>0?1:4.1,2);}
  else if(m==="call"){eyes(6);D(0,-14,3.4);g.save();g.translate(x+(o+side*9)*u,y-6*u);g.rotate(side*0.25);g.fillStyle="#000";g.fillRect(-6*u,-11*u,12*u,22*u);g.fillStyle="#fff";g.fillRect(-4*u,-8*u,8*u,14*u);g.restore();g.strokeStyle="#000";A(o+side*9,6,17,side>0?-0.9:2.6,side>0?0.1:4,2);}
  else if(m==="silly"){D(-9,1,6);D(-8,3,2.4,fill);L([4,4,9,1,4,-2],2.8);smile();g.beginPath();g.moveTo(x-3.4*u,y+13*u);g.lineTo(x-3.4*u,y+17*u);g.quadraticCurveTo(x,y+22*u,x+3.4*u,y+17*u);g.lineTo(x+3.4*u,y+13*u);g.closePath();g.fillStyle=line;g.fill();}
  else if(m==="sleepy"){A(-9,3,5,0.3,2.8);A(9,3,5,0.3,2.8);D(0,-13,2.4);text("z",o-side*2,10,11);text("z",o+side*3,20,15);text("Z",o+side*7,33,20);}
  else if(m==="tired"){D(-9,0,6);D(9,0,6);g.fillStyle=fill;g.fillRect(x-16*u,y-8*u,32*u,8*u);L([-15,0,-3,0]);L([15,0,3,0]);L([-13,-8,-6,-8],1.6);L([13,-8,6,-8],1.6);L([-4,-13,4,-13],2);}
  else if(m==="busy"){D(-9,1,2.6);D(9,1,2.6);A(-9,1,7,0,6.3,2.4);A(9,1,7,0,6.3,2.4);L([-2,2,2,2],2.4);L([-4,-13,4,-13],2);}
  else if(m==="hungry"){eyes(6);smile();L([1,-13,1,-19],2.6);g.fillStyle="#000";g.beginPath();g.moveTo(x+(o-side)*u,y-4*u);g.quadraticCurveTo(x+(o+side*7)*u,y-13*u,x+(o+side*14)*u,y-4*u);g.quadraticCurveTo(x+(o+side*7)*u,y+5*u,x+(o-side)*u,y-4*u);g.fill();path(g,[x+(o+side*12)*u,y-4*u,x+(o+side*20)*u,y-10*u,x+(o+side*20)*u,y+2*u],1);g.fill();disc(g,x+(o+side*3)*u,y-6*u,1.4*u,"#fff");}
  else if(m==="sad"){eyes(6,2);frown(6);tear(-12,-10);tear(13,-13);L([-15,11,-6,14],2);L([15,11,6,14],2);}
  else if(m==="grumpy"){D(-9,-1,4);D(9,-1,4);L([-16,9,-4,4],3.4);L([16,9,4,4],3.4);frown(6);}
  else if(m==="sick"){L([-13,5,-5,-3]);L([-13,-3,-5,5]);L([13,5,5,-3]);L([13,-3,5,5]);L([-6,-13,-3,-11,0,-13,3,-11,6,-13],2);g.strokeStyle="#000";L([side*5,-14,side*30,-6],3.4);disc(g,x+side*31*u,y+5*u,3.6*u,"#000");}
  else if(m==="happy"){A(-9,-1,5.4,3.4,6.1,3);A(9,-1,5.4,3.4,6.1,3);g.beginPath();g.arc(x,y+10*u,5*u,0,Math.PI,false);g.closePath();g.fillStyle=line;g.fill();D(-16,-7,1.3);D(16,-7,1.3);}
  else{A(-9,-1,5,3.4,6.1);A(9,-1,5,3.4,6.1);smile();}
}
function head(g,x,y,u,m,fill,line,side){
  function ear(a){path(g,[x+a*22*u,y-4*u,x+a*21*u,y-33*u,x+a*3*u,y-21*u],1);g.fillStyle=fill;g.fill();g.stroke();}
  g.strokeStyle="#000";g.lineWidth=3*u;ear(-1);ear(1);g.beginPath();g.arc(x,y,23*u,0,Math.PI*2,false);g.fillStyle=fill;g.fill();g.stroke();
  face(g,x,y,u,m,fill,line,side);
}
// ---- two cats, one scene for every pair of moods ----
function cuddle(g,cx,by,u,s,fill,line,m,o){
  // cx is the middle of the cat, by the floor, s points towards the other cat, o says how it sits
  var hy=62,hx=0,tilt=o.tilt||0,p=o.pose;
  function shape(){g.fillStyle=fill;g.fill();g.strokeStyle="#000";g.lineWidth=3*u;g.stroke();}
  function limb(a,b,c,d,e,f){
    function go(){g.beginPath();g.moveTo(a*s*u,-b*u);g.quadraticCurveTo(c*s*u,-d*u,e*s*u,-f*u);g.stroke();}
    g.strokeStyle=fill==="#000"?"#fff":"#000";g.lineWidth=11*u;go();g.strokeStyle=fill;g.lineWidth=fill==="#000"?9*u:6*u;go();
  }
  function tail(a,b,c,d,e,f){
    g.beginPath();g.moveTo(-a*s*u,-b*u);g.quadraticCurveTo(-c*s*u,-d*u,-e*s*u,-f*u);g.strokeStyle="#000";g.lineWidth=9*u;g.stroke();if(fill!=="#000"){g.strokeStyle=fill;g.lineWidth=4*u;g.stroke();}
  }
  g.save();g.translate(cx,by-(o.lift||0)*u);g.rotate((o.lean||0)*s);
  if(p==="curl"){hy=20;hx=15*s;g.beginPath();g.moveTo(-39*u,0);g.quadraticCurveTo(-44*u,-38*u,0,-38*u);g.quadraticCurveTo(44*u,-38*u,39*u,0);g.closePath();shape();tail(36,5,10,-3,-14,4);}
  else if(p==="flop"){hy=21;hx=20*s;tail(36,8,58,8,54,26);g.beginPath();g.moveTo(-41*u,0);g.quadraticCurveTo(-46*u,-25*u,-14*u,-25*u);g.quadraticCurveTo(40*u,-27*u,41*u,0);g.closePath();shape();}
  else if(p==="loaf"){hy=44;tail(28,5,52,2,46,16);g.beginPath();g.moveTo(-33*u,0);g.quadraticCurveTo(-37*u,-33*u,0,-34*u);g.quadraticCurveTo(37*u,-33*u,33*u,0);g.closePath();shape();}
  else{
    if(o.tail==="up"){tail(18,8,48,14,30,48);}else if(o.tail==="lash"){tail(18,6,52,2,40,24);tail(40,24,34,36,48,38);}else{tail(18,6,46,4,40,32);}
    g.beginPath();g.moveTo(-24*u,-1*u);g.quadraticCurveTo(-28*u,-46*u,0,-50*u);g.quadraticCurveTo(28*u,-46*u,24*u,-1*u);g.closePath();shape();
    g.strokeStyle=line;g.lineWidth=1.8*u;g.beginPath();g.moveTo(0,-3*u);g.lineTo(0,-15*u);g.stroke();
  }
  if(o.blanket){
    var i,z=hx?s:1,bl=function(){g.beginPath();g.moveTo(-44*z*u,1*u);g.lineTo(-42*z*u,-20*u);g.quadraticCurveTo(-14*z*u,-44*u,(hx?0:42)*z*u,(hx?-30:-20)*u);g.lineTo((hx?-4:44)*z*u,1*u);g.closePath();};
    g.save();bl();g.fillStyle="#fff";g.fill();g.clip();g.strokeStyle="#000";g.lineWidth=2.4*u;for(i=-80;i<60;i+=11){g.beginPath();g.moveTo(i*u,4*u);g.lineTo((i+34)*u,-44*u);g.stroke();}g.restore();
    bl();g.lineWidth=3*u;g.strokeStyle="#000";g.stroke();
  }
  g.save();g.translate(hx*u,-hy*u);g.rotate(tilt*s);head(g,0,0,u,m,fill,line,-s);
  if(o.hat){path(g,[-9*u,-21*u,9*u,-21*u,2*u,-44*u],1);g.fillStyle="#fff";g.fill();g.strokeStyle="#000";g.lineWidth=2.4*u;g.stroke();path(g,[-6*u,-28*u,6*u,-31*u]);g.stroke();disc(g,2*u,-45*u,3.4*u,"#000");}
  g.restore();
  if(o.arms==="up"){limb(-16,34,-34,44,-31,60);limb(16,34,34,44,31,60);}
  else if(o.arms==="open"){limb(-17,32,-32,30,-38,42);limb(17,32,32,30,38,42);}
  else if(o.arms==="round"){limb(14,34,30,38,44,30);}
  else if(o.arms==="give"){limb(14,30,22,20,30,23);}
  else if(o.arms==="cross"){g.strokeStyle=line;g.lineWidth=3.4*u;g.beginPath();g.moveTo(-15*u,-30*u);g.quadraticCurveTo(0,-20*u,14*u,-26*u);g.moveTo(15*u,-31*u);g.quadraticCurveTo(2*u,-22*u,-13*u,-24*u);g.stroke();}
  g.restore();
}
function prop(g,k,x,y,u,s){
  function L(p,w,c){var i,q=[];for(i=0;i<p.length;i+=2){q.push(x+p[i]*u,y-p[i+1]*u);}g.lineWidth=(w||2.4)*u;path(g,q,c);}
  function box(p){L(p,2.6,1);g.fillStyle="#fff";g.fill();g.strokeStyle="#000";g.stroke();}
  function steam(a){g.lineWidth=2*u;g.beginPath();g.moveTo(x+a*u,y-17*u);g.quadraticCurveTo(x+(a-4)*u,y-21*u,x+a*u,y-25*u);g.quadraticCurveTo(x+(a+4)*u,y-29*u,x+a*u,y-33*u);g.stroke();}
  g.strokeStyle="#000";g.fillStyle="#000";
  if(k==="soup"){box([-14,13,14,13,9,0,-9,0]);steam(-5);steam(5);}
  else if(k==="tea"){box([-8,14,8,14,7,0,-7,0]);g.lineWidth=2.4*u;g.beginPath();g.arc(x+9*u,y-7*u,4*u,-1.5,1.5,false);g.stroke();steam(0);}
  else if(k==="fish"){L([-16,3,16,3,11,-1,-11,-1],2.4,1);g.fill();g.beginPath();g.moveTo(x-12*u,y-9*u);g.quadraticCurveTo(x-2*u,y-18*u,x+7*u,y-9*u);g.quadraticCurveTo(x-2*u,y,x-12*u,y-9*u);g.fill();L([5,9,14,15,14,3],1,1);g.fill();disc(g,x-7*u,y-10.5*u,1.3*u,"#fff");}
  else if(k==="flower"){L([0,0,0,20],2.6);g.stroke();[0,1,2,3,4].forEach(function(i){var a=i*Math.PI*0.4;disc(g,x+Math.cos(a)*5.4*u,y-(26+Math.sin(a)*5.4)*u,4.4*u,"#000");});disc(g,x,y-26*u,3.4*u,"#fff");L([0,8,8,13],2.4);g.stroke();}
  else if(k==="hanky"){box([-11,15,10,17,12,2,-9,0]);L([-6,11,6,12],1.4);g.stroke();heart(g,x+1*u,y-7*u,3.4*u,"#000");}
  else if(k==="letter"){box([-14,18,14,18,14,0,-14,0]);L([-14,18,0,8,14,18],2.2);g.stroke();heart(g,x,y-7*u,3.6*u,"#000");}
  else if(k==="balloon"){g.lineWidth=1.8*u;g.beginPath();g.moveTo(x,y-18*u);g.quadraticCurveTo(x+6*u,y-40*u,x,y-62*u);g.stroke();disc(g,x,y-76*u,13*u,"#000");disc(g,x-4*u,y-80*u,3*u,"#fff");}
  else if(k==="pot"){box([-20,20,20,20,16,0,-16,0]);L([-25,22,25,22],3.4);g.stroke();steam(-9);steam(0);steam(9);}
  else if(k==="laptop"){box([-15,20,15,20,15,3,-15,3]);L([-20,1,20,1],4);g.stroke();heart(g,x,y-11*u,4*u,"#000");}
  else if(k==="yarn"){disc(g,x,y-9*u,9*u,"#000");g.strokeStyle="#fff";g.lineWidth=1.6*u;g.beginPath();g.arc(x-3*u,y-9*u,8*u,-1,1,false);g.stroke();g.beginPath();g.arc(x+4*u,y-4*u,9*u,3,4.8,false);g.stroke();g.strokeStyle="#000";g.lineWidth=2*u;g.beginPath();g.moveTo(x+8*u,y-3*u);g.quadraticCurveTo(x+16*u,y+2*u,x+20*u,y-4*u);g.stroke();}
  else if(k==="cup"){L([-6,7,6,9,5,-8,-5,-7],2.4,1);g.fillStyle="#fff";g.fill();g.stroke();}
}
var NEEDS={sick:"soup",tired:"tea",hungry:"fish",busy:"tea",grumpy:"flower",sad:"hanky",missing:"letter",excited:"balloon",silly:"yarn"};
var WORN={sleepy:1,tired:1,sick:1,sad:1,grumpy:1};
function sits(m,o){
  // how a cat holds itself in its own mood, before it reacts to the other one
  var P={happy:{tail:"up"},excited:{arms:"up",lift:9,tail:"up"},loved:{lean:0.1,tilt:0.14},missing:{tilt:-0.12},hug:{arms:"open"},call:{tilt:0.1},silly:{tilt:0.42,tail:"up",hat:1},sleepy:{pose:"curl"},tired:{pose:"flop",tilt:0.2},busy:{prop:"laptop"},hungry:{tilt:-0.06,tail:"up"},sad:{pose:"loaf",tilt:0.12},grumpy:{lean:-0.12,arms:"cross",tail:"lash"},sick:{pose:"loaf",blanket:1}}[m]||{},k,q={};
  for(k in P){q[k]=P[k];}return q;
}
function reacts(q,m,other){
  // what it does about the other one's mood
  if(WORN[m]){if(other==="loved"||other==="hug"||other==="sad"||(m!=="grumpy"&&WORN[other]&&other!=="grumpy")){q.lean=(q.lean||0)*0.3+0.05;}return null;}
  if(other==="hug"||(m==="hug"&&other!=="grumpy")){q.arms="round";q.lean=0.12;return null;}
  if(other==="sleepy"){q.tilt=0.2;return"tuck";}
  if(m==="busy"){return WORN[other]&&other!=="grumpy"?NEEDS[other]:null;}
  if(m===other){return null;}
  if(NEEDS[other]){if(!q.lift){q.arms="give";}q.lean=q.lean||0.05;return NEEDS[other];}
  return null;
}
// One line for every pair: rows are his mood, columns are hers, in the order of MOODS.
var PAIRS=[["Two very happy cats", "She has news, he has a balloon", "He smiles, she melts", "He sends a letter to cheer her up", "She asked for a hug, he was faster", "She rang, and he is all smiles", "She plays the fool, he loves it", "He tucks her in, smiling", "Long day for her, hot tea from him", "She works, he keeps the tea coming", "She is starving, he brought fish", "He lends her a hanky and a smile", "He tries a flower. Brave cat.", "Warm soup for her, made with a smile"], ["He is bouncing, she got him a balloon", "Somebody stop these two", "He cannot sit still, she cannot look away", "He is racing to post her a letter", "The bounciest hug in town", "She called! He is jumping!", "Balloons, yarn and no brakes", "He whispers his big news. She snores.", "He has energy for both, and tea for her", "He has news! She has a deadline.", "He found fish! She found a fork!", "He will jump until she smiles", "His joy, her frown, one flower", "The fastest soup delivery ever"], ["She is glowing, and he noticed", "He only has eyes for her big news", "Completely smitten", "A love letter for the one who misses him", "He never wants to let go", "Her voice is his favourite song", "He fell for the silliest cat alive", "He is watching over her dreams", "She rests, he adores", "He admires her, one cup at a time", "His heart is full, now for her tummy", "He loves her on rainy days too", "Even her frown is cute to him", "Soup, stirred with love"], ["She writes, so he will miss her less", "He misses her, she is bursting with news", "He sighs, she writes him a love letter", "Same moon, same wish", "The hug he has been waiting for", "He waited all day for this call", "She sends silly letters, he keeps them all", "He wishes he were in her dream", "He wishes he could pour her tea himself", "He waits quietly while she works", "He misses eating with her", "He is far away, but his hanky is not", "He misses her, even in this mood", "He wishes he could bring soup in person"], ["He needed a hug, she has plenty", "She nearly knocked him over with that hug", "She hugs him like she means it", "Finally, a hug for two lonely hearts", "The longest hug in history", "A hug by phone will have to do", "He wanted a hug, she brought a party hat", "He cuddles up to a sleeping cat", "She is tired, he is a good pillow", "One hug, then back to work", "Hugs first, then dinner", "He needed a hug, and so did she", "He wants a hug. She wants a flower.", "A careful hug for a poorly cat"], ["He rang at just the right time", "He calls, she squeals", "He says hello, she forgets her words", "His call, her whole day made", "He calls to send her a hug", "Both calling at once. Line busy!", "He calls, she answers in funny voices", "He calls, she mumbles goodnight", "A soft voice after her long day", "He rings. She will call back.", "He calls. She is chewing.", "He stays on the line until she smiles", "He calls. She breathes loudly.", "He calls to ask if she is resting"], ["His jokes are bad, she laughs anyway", "He is silly, and she is worse today", "She fell for the clown", "He pulls faces until she misses him less", "A party hat hug, very serious business", "He does the voices, she cannot breathe", "Double trouble", "He is trying so hard to be quiet", "He put the jokes away and made tea", "He is distracting her. With tea.", "He juggled the fish first", "A hanky, and his worst joke", "She will not laugh. She will not. She did.", "Doctor Silly prescribes soup"], ["She tucks him in and tiptoes away", "She has news! He has a pillow.", "She loves that sleepy face", "She misses him, he dreams of her", "She snuggles up, he never notices", "She rings, he snores", "She is planning to draw on his face", "Good night, you two", "He is asleep, and she is next", "She works late, he keeps the bed warm", "Midnight snack for her, dreams for him", "He sleeps close, so she is not alone", "He snores. She is not amused.", "He dozed off beside her blanket"], ["She pours his tea and hums", "She wants to dance, he wants to sit", "She loves her worn out cat", "Tea now, a long talk later", "She hugs the tired right out of him", "He is tired, but never for her call", "She jokes, he smiles with one eye", "She is asleep, he is almost there", "Rest now, both of you", "She is swamped, and still makes his tea", "She brings tea, and eats his biscuits", "Worn out and weepy, side by side", "He is too tired to argue", "He is worn out, she is unwell. Rest day."], ["She hums, he types", "She cannot wait, he has one more email", "She could watch him work all day", "She sends tea, and misses him quietly", "She hugs him, laptop and all", "She rings, he forgets the meeting", "She is making faces behind his screen", "He types softly while she sleeps", "He stops work to make her tea", "Two busy cats, one heart", "Her stomach is louder than his keyboard", "Work can wait, she cannot", "He works. She glares at the laptop.", "Soup now, emails later"], ["She knew he would be hungry", "She has news, he has room for dessert", "She feeds him, that is how he knows", "She sent fish, he sent a letter", "He wanted food, he got a hug", "She asks what he ate. Nothing yet.", "She told him the yarn is spaghetti", "He is chewing as quietly as he can", "Tea for her, then he raids the kitchen", "He made her tea and ate the biscuits", "Biryani for two", "He even offered her his last bite", "She is cross, he is hungry, send help", "He made soup and hardly tasted it"], ["She is sharing her sunshine", "She saves her news and holds his paw", "She loves him right through it", "She wishes she could dry his tears", "She just holds him", "She calls, and lets him talk", "She is trying every joke she knows", "She sleeps close, so he feels better", "Too tired for words, close enough to help", "She stops everything, he needs her", "A hanky, and half of her dinner", "A hard day, but together", "She is cross with whoever upset him", "She is unwell, and he worries"], ["She brings a flower and waits it out", "She is sunshine, he is thunder", "She thinks his angry face is adorable", "She even misses his bad moods", "She wants a hug, he needs one", "She calls. He says he is fine.", "She will make him laugh, just watch", "She fell asleep mid argument", "Neither has the energy to make up yet", "She works while he cools down", "She thinks he just needs a snack", "Time to say sorry, both of you", "Nobody is talking. Yet.", "He is cross that she is unwell"], ["She is the best nurse in the world", "She ran all the way with the soup", "She serves soup with hearts in her eyes", "She wishes she could check his fever", "She does not mind catching it", "She calls every hour to check on him", "She wore a party hat for her patient", "She fell asleep looking after him", "She is tired, he is unwell, nobody cooks", "She works from his bedside", "She tasted the soup. Twice.", "She hates seeing him unwell", "She is cross with his germs", "Blankets for everyone"]];
var SOLO=[["He is all smiles today", "He has big news", "He is thinking of somebody", "He keeps looking at the door", "He is holding out for a hug", "He is waiting by the phone", "He put the hat on himself", "He is out like a light", "He needs a slow evening", "He is head down at work", "He is staring at the fridge", "He could use some kindness today", "He is not in the mood", "He is under a blanket today"], ["She woke up glowing", "She is bursting to tell him", "She is daydreaming again", "She is counting the days", "She would like a hug, please", "She wants to hear his voice", "She is up to something", "She is already dreaming", "She has earned a rest", "She has a lot on her plate", "She is dreaming of biryani", "She needs a gentle day", "She would like an apology. Any apology.", "She needs rest and soup"]];
function pairSays(a,b){
  var i,x=-1,y=-1;for(i=0;i<MOODS.length;i++){if(MOODS[i][0]===a){x=i;}if(MOODS[i][0]===b){y=i;}}
  return x>=0&&y>=0?PAIRS[x][y]:x>=0?SOLO[0][x]:y>=0?SOLO[1][y]:"";
}
function scene(g,w,h,a,b,hc){
  var u=Math.min(w/198,h/130),c=w/2,by=h-4*u,A=sits(a),B=sits(b),ga=reacts(A,a,b),gb=reacts(B,b,a),d=27,i,x,mid=null,low={curl:1,flop:1},phone=a==="call"||b==="call",far=false;
  if(low[A.pose]){d+=11;}if(low[B.pose]){d+=11;}
  if(a==="grumpy"||b==="grumpy"){d=Math.max(d,34);}
  if(a==="missing"&&b==="missing"){d=50;far=true;}
  if(a==="grumpy"&&b==="grumpy"){d=42;}
  if((a==="loved"&&b==="loved")||(a==="hug"&&b==="hug")){d=29;A.lean=B.lean=0.07;A.tilt=B.tilt=0.24;}
  else if(A.arms==="round"||B.arms==="round"){d=Math.max(d,33);}
  if(a==="hungry"&&b==="hungry"){d=43;mid="pot";}
  if(a==="silly"&&b==="silly"){d=42;mid="yarn";}
  if(a==="sleepy"&&b==="sleepy"){d=38;}
  if(a==="excited"&&b==="excited"){A.lift=6;B.lift=15;d=36;}
  if(ga==="tuck"){B.blanket=1;ga=null;}if(gb==="tuck"){A.blanket=1;gb=null;}
  if((ga||gb)&&!far){d=Math.max(d,ga&&gb?46:39);}
  if(A.prop||B.prop){d=Math.max(d,34);}
  if(phone){A.arms=low[A.pose]?null:"give";B.arms=low[B.pose]?null:"give";d=Math.max(d,44);ga=gb=null;}
  cuddle(g,c-d*u,by,u,1,"#000","#fff",a,A);cuddle(g,c+d*u,by,u,-1,"#fff","#000",b,B);
  if(A.prop){prop(g,A.prop,c-(d+2)*u,by,u,1);}if(B.prop){prop(g,B.prop,c+(d+2)*u,by,u,-1);}
  if(mid){prop(g,mid,c,by,u,1);}
  if(ga){prop(g,ga,c-(gb?11:3)*u,by-(ga==="balloon"?8:0)*u,u,1);}
  if(gb){prop(g,gb,c+(ga?11:3)*u,by-(gb==="balloon"?8:0)*u,u,-1);}
  if(phone){x=(d-31)*u;prop(g,"cup",c-x,by-28*u,u,1);prop(g,"cup",c+x,by-28*u,u,-1);g.strokeStyle="#000";g.lineWidth=1.8*u;g.beginPath();g.moveTo(c-x+5*u,by-28*u);g.quadraticCurveTo(c,by-12*u,c+x-5*u,by-28*u);g.stroke();}
  // the sky above them
  if(a==="grumpy"&&b==="grumpy"){g.strokeStyle="#000";g.lineWidth=3*u;g.beginPath();for(i=0;i<=60;i++){g.lineTo(c+(Math.cos(i*0.55)*(5+i*0.16))*u,by-(104+Math.sin(i*0.55)*(4+i*0.07))*u);}g.stroke();path(g,[c+2*u,by-92*u,c-4*u,by-82*u,c+3*u,by-82*u,c-3*u,by-72*u]);g.stroke();}
  else if(far){moon(g,c,by-104*u,14*u,0.18,"#000","#fff");g.strokeStyle="#000";g.lineWidth=2*u;g.beginPath();g.arc(c,by-104*u,14*u,0,6.3,false);g.stroke();for(i=0;i<3;i++){heart(g,c+(i-1)*15*u,by-(58+(i===1?7:0))*u,4.4*u,hc);}}
  else if(a==="sleepy"&&b==="sleepy"){disc(g,c,by-92*u,19*u,"#000");disc(g,c+9*u,by-98*u,17*u,"#fff");[[-44,96],[38,106],[-26,116],[50,82]].forEach(function(q){disc(g,c+q[0]*u,by-q[1]*u,2.2*u,"#000");});heart(g,c,by-66*u,7*u,hc);}
  else if(a==="excited"&&b==="excited"){for(i=0;i<16;i++){x=(i*37%150)-75;g.save();g.translate(c+x*u,by-(100+(i*23%26))*u);g.rotate(i);g.fillStyle="#000";g.fillRect(-1.6*u,-4*u,3.2*u,8*u);g.restore();}heart(g,c,by-104*u,9*u,hc);}
  else if((a==="silly"||a==="happy")&&(b==="silly"||b==="happy")){heart(g,c,by-108*u,10*u,hc);[-1,1].forEach(function(k){x=c+k*24*u;disc(g,x,by-108*u,3.4*u,"#000");g.fillRect(x+2*u,by-122*u,2*u,14*u);g.fillRect(x+2*u,by-122*u,7*u,3*u);});}
  else if((a==="grumpy"&&WORN[b])||(b==="grumpy"&&WORN[a])){heart(g,c,by-106*u,11*u,hc);g.strokeStyle="#fff";g.lineWidth=3*u;path(g,[c+1*u,by-117*u,c-4*u,by-109*u,c+4*u,by-103*u,c,by-92*u]);g.stroke();}
  else if(a==="loved"&&b==="loved"){heart(g,c,by-110*u,13*u,hc);[[-26,112,5],[26,113,6],[-46,98,4],[47,97,4.6],[-14,124,3.4],[15,124,3]].forEach(function(q){heart(g,c+q[0]*u,by-q[1]*u,q[2]*u,hc);});}
  else{heart(g,c,by-108*u,(a==="loved"||b==="loved"?12:9)*u,hc);if(a==="loved"||a==="hug"){heart(g,c-20*u,by-114*u,5*u,hc);}if(b==="loved"||b==="hug"){heart(g,c+20*u,by-114*u,5*u,hc);}}
}


export { disc, heart, moon, rnd, scene, moodOf, moodSays, pairSays };
