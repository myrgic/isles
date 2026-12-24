// The isles: one sea with five islands in it, for area/isles.js. An arena like those of src/b3darena.js, only wide: B3_ISLES.L says where each island lies, B3_ISLES.h(x, z) how high the ground is anywhere (the sea floor too), B3_ISLES.SEA where the water stands. Author: wingnut.
const B3_ISLES=(()=>{
  const H=b3.hex,mix=b3.mix,mul=b3.mul,sm=(a,b,v)=>a<b?b3.smooth(a,b,v):1-b3.smooth(b,a,v),TAU=Math.PI*2,SEA=-1.6;
  // dock: which way the landing stage runs out from the middle; spots: where something may lie buried [how far out of its radius, which way], and what a letter says of it
  const L=[
    {id:"hearth",name:"Hearth Isle",x:0,z:0,r:62,p:.4,dock:0,sand:0xf0dca4,land:0x86cc60,num:0,spots:[[.62,2.5,"Home is where the fire is. Behind the house, where nobody sweeps."],[.7,4.1,"Turn your back on the boat and walk till your feet get sandy."]]},
    {id:"palm",name:"Palm Cay",x:-215,z:-95,r:48,p:2.1,dock:1.2,sand:0xf8e6b4,land:0xeedc9c,num:1,spots:[[.5,3.6,"Where the coconuts fall and nobody minds."],[.62,5.4,"Ask the tallest palm. It won't answer, but dig anyway."]]},
    {id:"pine",name:"Pinewood",x:170,z:-225,r:68,p:3.7,dock:5.6,sand:0xd8c49c,land:0x5c9c58,num:0,spots:[[.12,0,"As high as the pines go, and then look down."],[.58,2.2,"In among the pines, where it is always a bit Sunday."]]},
    {id:"ember",name:"Ember Rock",x:265,z:85,r:54,p:5.2,dock:4.4,sand:0x6c5a58,land:0x4c3e42,num:2,spots:[[.66,1.0,"Warm underfoot, and warmer the wrong way."],[.7,2.9,"In the lee of the smoking hill."]]},
    {id:"lantern",name:"Lantern Reef",x:-160,z:215,r:52,p:1.3,dock:2.6,sand:0xe4d8f0,land:0x5a9a98,num:0,spots:[[.3,4.6,"Where the lamps grew by themselves."],[.6,.6,"Follow the glow until your shoes light up."]]}];
  for(const i of L){i.dx=Math.sin(i.dock);i.dz=Math.cos(i.dock);i.end=i.r*1.0+19}
  // how far out of an island a place is: 0 its middle, 1 the water's edge
  const out=(i,x,z)=>{const dx=x-i.x,dz=z-i.z,a=Math.atan2(dz,dx),k=1+.09*Math.sin(a*2+i.p)+.06*Math.sin(a*3+i.p*2.3)+.035*Math.sin(a*5+i.p*4);return Math.hypot(dx,dz)/(i.r*k)};
  const rise={hearth:(d,x,z)=>1.2*sm(.7,.2,d)+.35*Math.sin(x*.11)*Math.cos(z*.13),palm:(d,x,z)=>.7*Math.sin(x*.13+1)*Math.cos(z*.11)*sm(.8,.5,d),pine:(d,x,z)=>12*sm(.72,.05,d)+1.1*Math.sin(x*.09)*Math.cos(z*.1)*sm(.8,.5,d),
    ember:(d)=>17*sm(.6,.17,d)-(d<.17?5*sm(.17,.1,d):0),lantern:(d,x,z)=>2.6*sm(.75,.3,d)+.8*Math.sin(x*.16)*Math.sin(z*.14)*sm(.8,.5,d)};
  const on=(i,x,z)=>{const d=out(i,x,z);if(d>=1)return Math.max(-11,SEA-(d-1)*30);const y=SEA+3*sm(1,.8,d);return d<.84?y+rise[i.id](d,x-i.x,z-i.z)*sm(.84,.7,d):y};
  const h=(x,z)=>{let y=-11;for(const i of L)if(Math.abs(x-i.x)<i.r*1.7&&Math.abs(z-i.z)<i.r*1.7)y=Math.max(y,on(i,x,z));return y};
  const at=(x,z,k=1.35)=>L.find(i=>out(i,x,z)<k)||null;
  const O=typeof B3_ARENAS!=="undefined"?B3_ARENAS:null,K=O&&O.K;
  if(O)O.A.isles=(M,t)=>{K.sky(M,t,{clouds:12,seed:21});const r=M.seed;
    // the sea, in squares, and none under dry land: a sheet that size laid close beneath the ground shows through it
    const sq=32,far=480,wat=H(0x3f9fc8),quad=(x0,z0,x1,z1)=>M.quad([x0,SEA,z1],[x1,SEA,z1],[x1,SEA,z0],[x0,SEA,z0],wat,3,1,[0,1,0]),cut=(x,z,w)=>{let n=0;for(const u of [0,.5,1])for(const v of [0,.5,1])if(h(x+u*w,z+v*w)>SEA+.8)n++;if(n===9)return;if(n&&w>5){const q=w/2;cut(x,z,q);cut(x+q,z,q);cut(x,z+q,q);cut(x+q,z+q,q);return}quad(x,z,x+w,z+w)};
    for(let x=-far;x<far;x+=sq)for(let z=-far;z<far;z+=sq)cut(x,z,sq);for(let k=0;k<4;k++)for(let j=-3;j<3;j++){const E=1600,c=[[-E,-E,E,-far],[-E,far,E,E],[-E,-far,-far,far],[far,-far,E,far]][k];if(j===-3)quad(...c)}
    for(const i of L){const sand=H(i.sand),land=H(i.land),path=mix(sand,H(0xc9a870),.5),f=(x,z)=>on(i,x,z),
        inland=(x,z)=>sm(.80,.72,out(i,x,z)+.03*Math.sin(x*.5)*Math.cos(z*.6)),
        way=(x,z)=>{const u=(x-i.x)*i.dx+(z-i.z)*i.dz,v=(x-i.x)*i.dz-(z-i.z)*i.dx;return u>4&&Math.abs(v+Math.sin(u*.2)*1.2)<3.4?1:0};
      M.ground(0,i.r*1.36,30,76,f,(x,z)=>{const y=f(x,z),k=inland(x,z);let c=mix(y<SEA+.5?mul(sand,.78):sand,land,k);if(i.id==="pine")c=mix(c,H(0x4a8450),sm(5,11,y)*.6);if(i.id==="ember")c=mix(c,H(0x2c2428),sm(5,15,y));if(way(x,z)&&i.id!=="ember")c=mix(c,path,.75*k);return y<-3?mul(c,.7):c},{num:(x,z)=>inland(x,z)>.5&&!(way(x,z)&&i.id!=="ember")?i.num:i.id==="ember"?2:1,x:i.x,z:i.z});
      // the landing stage: boards on posts, a lamp at its end
      const wood=H(0xb8885c),y0=.9,from=i.r*.84,yaw=Math.atan2(i.dx,i.dz);for(let u=from;u<i.end;u+=2.6)M.box(i.x+i.dx*u,y0-.6,i.z+i.dz*u,8,.6,2.62,mul(wood,.84+r()*.26),0,0,yaw);
      for(let u=from+6;u<i.end+1;u+=9)for(const q of [-1,1]){const x=i.x+i.dx*u+i.dz*q*4.2,z=i.z+i.dz*u-i.dx*q*4.2;M.lathe(x,z,[[.5,-9],[.5,y0+1.5],[.3,y0+1.9]],7,H(0x7a5638))}
      {const x=i.x+i.dx*(i.end-1)+i.dz*4.2,z=i.z+i.dz*(i.end-1)-i.dx*4.2;M.lathe(x,z,[[.4,y0],[.3,y0+8]],6,H(0x4a3a34));M.ball(x,y0+8.8,z,1,1.2,1,t.stars||t.day===.35?[1.5,1.2,.6]:[1.1,1,.8],{seg:8,rows:5,kind:1})}
      const free=(x,z,q)=>{const u=(x-i.x)*i.dx+(z-i.z)*i.dz,v=Math.abs((x-i.x)*i.dz-(z-i.z)*i.dx);return!(u>0&&v<q)},
        strew=(n,a,b,fn,q=7,hard=false)=>{for(let k=0;k<n;k++){const w=(k+r()*.8)/n*TAU*3.7,d=i.r*(a+(b-a)*Math.sqrt(r())),x=i.x+Math.cos(w)*d,z=i.z+Math.sin(w)*d;if(free(x,z,q)){const n0=M.stands.length;fn(x,z,f(x,z));if(!hard)M.stands.length=n0}}}, // (only what is said to stand in the way does (trunk): leaves, bushes, mushrooms and pebbles are walked through)
        big=[],trunk=(x,z,w)=>big.push([x,z,w]);
      strew(16,.86,.98,(x,z,y)=>M.lathe(x,z,[[.8,y],[.5,y+.35],[.05,y+.6]],6,[H(0xffb7a0),H(0xfff0dc),H(0xe9a3c4)][r()*3|0],{flat:true}));
      strew(9,.93,1.12,(x,z,y)=>M.rock(x,z,1.6+r()*2.4,1.6+r()*2,i.id==="ember"?H(0x4c4046):i.id==="lantern"?H(0x9088b0):H(0xb0a08c),{y}),9);
      if(i.id==="hearth"){
        strew(9,.62,.76,(x,z,y)=>{K.leafy(M,x,z,.8+r()*.35,mix(H(0x4fa348),H(0x7cc454),r()),{y});trunk(x,z,1.2)},14);strew(12,.5,.78,(x,z,y)=>K.bush(M,x,z,.6+r()*.4,H(0x5aad4c),{y,dots:r()<.5?H(0xff8aa8):null}),12);
        strew(150,.1,.78,(x,z,y)=>{if(Math.hypot(x,z)>15)M.tuft(x,z,1.3+r()*1.3,5,H(0x62ad48),{y,tip:H(0xaee06a)})},4);strew(60,.3,.78,(x,z,y)=>K.flower(M,x,z,[H(0xfff4f8),H(0xff9ab8),H(0xffe070),H(0xb8a0ff)][r()*4|0],y),4);
        // the fire, and a ring of stones and logs about it
        const y=f(0,0);for(let k=0;k<11;k++){const a=k/11*TAU;M.rock(Math.cos(a)*3,Math.sin(a)*3,.8,.9,H(0x9a948c),{y,kit:false})}for(let k=0;k<3;k++){const a=k*2.1+.4,p=q=>[Math.cos(a)*q*2,y+.4+(q>0?1.2:0),Math.sin(a)*q*2];const A=p(-1),B=p(1),n=[Math.sin(a)*.4,0,-Math.cos(a)*.4];for(const s of [1,-1])M.quad([A[0]-n[0],A[1],A[2]-n[2]],[A[0]+n[0],A[1]+.4*s,A[2]+n[2]],[B[0]+n[0],B[1]+.4*s,B[2]+n[2]],[B[0]-n[0],B[1],B[2]-n[2]],H(0x6b4a32),0,0,[0,1,0])}
        K.flame(M,0,y+.7,0,1.9);K.flame(M,.7,y+.5,.5,1.2);K.flame(M,-.6,y+.5,-.5,1.3);M.stands.push([0,0,3.4]);
      }else if(i.id==="palm"){strew(15,.25,.8,(x,z,y)=>{K.palm(M,x,z,.95+r()*.5,{y});trunk(x,z,.95)},9);strew(50,.3,.8,(x,z,y)=>M.tuft(x,z,2+r()*1.6,5,H(0x8fae5a),{y,tip:H(0xd9dc8a)}));strew(10,.3,.7,(x,z,y)=>M.ball(x,y+.6,z,.75,.75,.8,H(0x8a6440),{seg:7,rows:5}));
      }else if(i.id==="pine"){strew(46,.22,.8,(x,z,y)=>{K.pine(M,x,z,.95+r()*.75,mix(H(0x2f7a4c),H(0x4f9a5a),r()),{y});trunk(x,z,1)},9);strew(80,.15,.8,(x,z,y)=>M.tuft(x,z,1.5+r()*1.6,5,H(0x4f8f4c),{y,tip:H(0x8cc070)}));strew(14,.2,.7,(x,z,y)=>{M.lathe(x,z,[[.28,y],[.22,y+1.1]],6,H(0xf4e8d0));M.ball(x,y+1.1,z,.9,.6,.9,H(0xd85a44),{seg:8,rows:4,half:true})});
        const x=i.x,z=i.z;for(const [u,v,s] of [[4,1,2.6],[-3.4,3,2],[-1,-4,2.3]])M.rock(x+u,z+v,s,s*1.6,H(0xa8a49c),{y:f(x+u,z+v)});
      }else if(i.id==="ember"){M.ground(0,i.r*.145,5,26,()=>11.2+2,H(0xff7a22),{kind:4,x:i.x,z:i.z});strew(26,.55,.86,(x,z,y)=>M.rock(x,z,1.4+r()*2.6,1.8+r()*3,H(0x54464a),{y}),9);strew(12,.62,.84,(x,z,y)=>K.crystal(M,x,z,.45+r()*.4,[1.3,.62,.25],{y,kind:1,n:3}),9);strew(26,.55,.86,(x,z,y)=>M.tuft(x,z,1.5+r(),4,H(0x7a6a50),{y,tip:H(0xd89050)}));
      }else{strew(16,.2,.8,(x,z,y)=>{K.crystal(M,x,z,.55+r()*.7,[H(0x7adcf0),H(0xb898ff),H(0xff9ae0)][r()*3|0],{y,kind:t.stars||t.day===.35?1:5});trunk(x,z,1.1)},9);strew(20,.25,.82,(x,z,y)=>{const s=.7+r()*1.1,c=[H(0x8af0e0),H(0xc8a8ff),H(0xffb0e4)][r()*3|0];M.lathe(x,z,[[.35*s,y],[.28*s,y+2.4*s]],7,H(0xe8e0f4));M.ball(x,y+2.3*s,z,1.7*s,1.1*s,1.7*s,k=>mul(c,.9+k*.4),{seg:10,rows:4,half:true,kind:t.stars||t.day===.35?1:0})},8);strew(90,.2,.82,(x,z,y)=>M.tuft(x,z,1.4+r()*1.4,5,H(0x4c8c90),{y,tip:H(0x9ae8d8)}))}
      M.stands.push(...big)}
    return{env:Object.assign(K.env(t,{wat:t.stars?H(0x0f3466):t.day===.35?H(0x2a5a94):H(0x1f7fb0),wat2:t.stars?H(0x245a92):t.day===.35?H(0x5a86b8):H(0x4cbccc),fog:[170,620,.95,0]})),amb:"none"}};
  return{L,h,at,out,SEA,edge:430}})();
