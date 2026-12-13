// Alternating settlements leave an open passage through the middle of the map.
const first = 6300, spacing = 460;
export const expeditionShader = `
fn camp(p:vec2f)->vec2f{
 let row=round((p.y-${first}.)/${spacing}.);
 let side=select(1.,-1.,i32(row)%2==0);
 let drift=select(0.,9.*sin(frame.y*.44+row),row>=8.);
 return vec2f((p.x-300.)*side-220.-drift,p.y-${first}.-row*${spacing}.);
}
fn iceEdge(p:vec2f)->f32{
 return p.y-9700.+62.*sin(p.x*.019)+43.*(noise(p*.032)-.5);
}
fn polarMix(p:vec2f)->f32{
 return smoothstep(7510.,8080.,p.y+70.*sin(p.x*.014)+120.*(noise(p*.011)-.5));
}
fn pyramid(q:vec2f)->f32{
 let a=abs(q);
 let b=abs(q-vec2f(-120.,120.));
 return max(0.,max(100.-max(a.x,a.y),50.-max(b.x,b.y)));
}
fn distantLand(p:vec2f)->vec3f{
 let q=camp(p);
 let grain=noise(p*.39);
 let wind=noise(p*.009);
 let sandWave=sin(p.y*.045+p.x*.013+wind*3.);
 var sand=mix(vec3f(.85,.48,.22),vec3f(1.,.84,.48),.52+.32*sandWave+.16*grain);
 sand+=.035*sin(p.y*.53+wind*15.);
 let pool=length(q*vec2f(1.,1.35))-53.+12.*(noise(p*.04)-.5);
 if(pool<21.){sand=mix(vec3f(.37,.65,.2)+grain*.12,sand,smoothstep(8.,21.,pool));}
 if(pool<1.){sand=mix(vec3f(.01,.48,.59),vec3f(.35,.95,.86),smoothstep(-37.,1.,pool))+.1*noise(p*vec2f(.07,.31)+frame.y*.6);}
 let valley=p.x-300.+42.*sin(p.y*.013);
 let glacier=abs(valley)+22.*wind;
 let fracture=abs(sin(p.y*.058+wind*7.+noise(p*.036)*1.6));
 var snow=mix(vec3f(.68,.83,.97),vec3f(1.),wind+grain*.12);
 let ice=vec3f(.22,.65,.87)+.19*wind+.09*grain-.18*(1.-smoothstep(0.,.16,fracture));
 snow=mix(ice,snow,smoothstep(61.,83.,glacier));
 let coast=iceEdge(p);
 if(coast>0.){
 let waves=noise(p*vec2f(.033,.15)+vec2f(frame.y*.26,frame.y*.72));
 snow=vec3f(.025,.14,.28)+vec3f(.06,.27,.34)*(wind+waves*.36);
 let outline=length(q*vec2f(1.,.69))-112.+27.*(noise(q*.029+floor((p.y+230.)/460.))-.5);
 let rim=min(outline,coast);
 snow+=vec3f(.09,.32,.34)*(1.-smoothstep(0.,34.,rim));
 if(rim<8.){snow=vec3f(.3,.76,.91);}
 if(rim<0.){snow=vec3f(.63,.83,.96)+.13*wind+.04*grain;}
 if(rim>20. && waves>.92){snow+=.31;}
 let chip=p+vec2f(6.*sin(frame.y*.6),0.);
 if(rim>34. && length(fract(chip/54.)-.5)<.16*hash(floor(chip/54.))){snow+=vec3f(.32,.47,.52);}
 }
 return mix(sand,snow,polarMix(p));
}
fn expeditionHeight(p:vec2f,rough:f32)->f32{
 let q=camp(p);
 let opposite=q+vec2f(440.,0.);
 let dune=pow(.5+.5*sin(p.y*.045+p.x*.013+noise(p*.009)*3.),2.)*29.;
 let clearing=smoothstep(135.,205.,length(q));
 let sand=max(dune*clearing*smoothstep(92.,145.,length(opposite)),pyramid(opposite)*1.16);
 let snow=clamp((rough-.17)*345.,0.,227.)*smoothstep(83.,210.,abs(p.x-300.+42.*sin(p.y*.013)))*clearing;
 let coast=iceEdge(p);
 if(coast>0.){
 let cone=156.-length(opposite*vec2f(1.25,1.))*1.55;
 let spire=99.-distance(opposite,vec2f(-62.,74.))*1.74;
 return max(0.,max(cone,spire))*(.84+rough*.28)*smoothstep(0.,70.,coast);
 }
 return mix(sand,snow*(1.-smoothstep(-170.,0.,coast)),polarMix(p));
}
fn expeditionRock(p:vec2f,z:f32,light:f32)->vec3f{
 let q=camp(p)+vec2f(440.,0.);
 let ramp=floor(clamp(light,0.,1.)*5.)*.095; 
 var sand=vec3f(1.,.78,.43)*(.73+ramp);
 if(pyramid(q)>0.){
 let face=select(select(.93,.62,q.x>0.),select(.74,1.13,q.y>0.),abs(q.y)>abs(q.x));
 sand=vec3f(1.,.76,.43)*select(.52+ramp*1.36,face,max(abs(q.x),abs(q.y))<100.);
 sand+=.05*step(.9,fract(q.x*.07+q.y*.07));
 sand+=.055*step(.81,fract(z*.17));
 if(z>104.){sand=vec3f(1.,.94,.55);}
 }
 let ice=iceEdge(p)>0.||z<52.;
 var snow=mix(vec3f(.32,.57,.8),vec3f(.97,.99,1.),clamp(light*1.25,0.,1.));
 if(ice){snow=mix(vec3f(.21,.65,.91),snow,smoothstep(0.,84.,z));}
 return mix(sand,snow,polarMix(p));
}
`;

export function settlements(distance: number, time: number) {
  const data: number[] = [];
  const wood = 17,
    tan = 18,
    cream = 20,
    aqua = 21,
    red = 22,
    green = 23,
    lime = 24,
    dark = 26,
    black = 27,
    ice = 31,
    snow = 32,
    gray = 33;
  for (let i = 0; i < 13; i++) {
    const y = first + spacing * i;
    if (distance - y < -250 || distance - y > 1200) continue;
    const side = i % 2 ? 1 : -1, t = time * .44 + i;
    const x = 300 + side * (220 + (i >= 8 ? 9 * Math.sin(t) : 0));
    const box = (
      a: number,
      b: number,
      z: number,
      w: number,
      d: number,
      h: number,
      color: number,
      angle = 0,
    ) => {
      data.push(x + side * a, y + b, z, w, d, h, color, side * angle);
    };
    const tent = (a: number, b: number, color: number) => {
      box(a, b, 0, 46, 36, 2, wood);
      for (let k = 0; k < 6; k++) {
        box(a, b, 2 + k * 3, 42 - k * 7, 34, 3, color);
      }
      box(a, b, 20, 4, 39, 2, cream);
      box(a, b - 18, 2, 11, 2, 10, dark);
      box(a + 17, b + 12, 0, 2, 2, 33, wood);
      box(a + 23, b + 12, 28, 12, 2, 6, red);
    };
    if (i < 4) {
      if (i !== 1) tent(-36, 76, cream);
      tent(27, 96, red);
      tent(i % 2 === 0 ? -26 : 30, -92, aqua);
      for (
        const [a, b] of [[-58, 16], [53, -26], [6, 49], [-49, -40], [30, -47]]
      ) {
        box(a, b, 0, 5, 5, 23, wood);
        for (let j = 0; j < 7; j++) {
          const r = j * .898 + .1 * Math.sin(t * 3 + j);
          for (let k = 1; k <= 3; k++) {
            box(
              a + 6 * k * Math.cos(r),
              b + 6 * k * Math.sin(r),
              26 - k * k,
              9,
              9 - 2 * k,
              2,
              j % 2 ? lime : green,
              r,
            );
          }
        }
      }
    } else if (i < 8) {
      for (
        const [a, b] of [[-42, 39], [34, 56], [5, -16], [-50, -74], [42, -92]]
          .slice(0, 3 + i % 3)
      ) {
        for (let k = 0; k < 6; k++) {
          const r = (24 - Math.abs(b % 6)) * Math.sqrt(1 - (k / 6) ** 2);
          box(a, b, k * 4, r * 2, r * 1.22, 4, k % 2 ? cream : ice);
          box(a, b, k * 4, r * 1.22, r * 2, 4, snow);
          box(a, b, k * 4, r * 1.76, r * 1.76, 4, k % 2 ? snow : ice);
        }
        box(a, b - 26, 0, 19, 21, 12, ice);
        box(a, b - 26, 12, 15, 21, 3, snow);
        box(a, b - 37, 0, 12, 2, 10, black);
        box(a, b - 38, 1, 7, 1, 6, tan);
      }
    } else {
      if (i % 3 !== 0) tent(-33, 68, red);
      if (i % 3 !== 2) tent(23, 86, tan);
      if (i % 3 === 0) tent(-32, 65, aqua);
      // Bears and cubs pad across the floe.
      for (const [a, b, s] of [[-44, 4, 1], [-15, -12, .67], [29, 11, .9]]) {
        if (i % 2 && a === 29) continue;
        const u = a + 7 * Math.sin(t * 2 + b);
        box(u, b, 2, 24 * s, 34 * s, 4, gray);
        for (const k of [-1, 1]) {
          for (const j of [-1, 1]) {
            box(
              u + 9 * k * s,
              b + (10 * j + 3 * Math.sin(t * 7 + j * k)) * s,
              0,
              7 * s,
              10 * s,
              6,
              ice,
            );
          }
        }
        box(u, b, 5, 20 * s, 33 * s, 9, snow);
        box(u, b - 16 * s, 9, 19 * s, 17 * s, 10, snow);
        box(u, b - 25 * s, 10, 8 * s, 6 * s, 5, black);
        for (const k of [-1, 1]) {
          box(u + 7 * k * s, b - 11 * s, 18, 5 * s, 5 * s, 3, cream);
          box(u + 4 * k * s, b - 20 * s, 19, 2, 2, 1, black);
        }
      }
      for (let j = 0; j < 2 + i % 3; j++) {
        const a = -49 + j * 32, b = -72 + 17 * Math.sin(j * 5 + i);
        box(a, b, 0, 14, 29, 8, gray);
        box(a, b - 12, 6, 13, 13, 8, dark);
        box(a, b - 19, 8, 8, 6, 4, tan);
        for (const k of [-1, 1]) {
          box(
            a + k * 9,
            b - 3,
            2,
            11,
            5,
            3,
            black,
            k * (.7 + .24 * Math.sin(t * 6 + j)),
          );
          box(a + k * 4, b + 16, 0, 6, 9, 3, black, k * .45);
        }
      }
    }
  }
  return new Float32Array(data);
}
