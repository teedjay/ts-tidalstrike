import { tourStart } from "./tour.ts";
// From the waterfront inland, west to east. Shared with the ground shader.
const districts = [
  " PHHP ",
  "HHTPWH",
  "WPTTHP",
  "HHPTHH",
  " PHHWP",
  "H  PH ",
];
const lotTypes = " PHWT";
// Each instance is a solid block in map coordinates, with elevation above sea level.
export function cityBlocks() {
  const blocks: number[] = [];
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    material: number,
  ) {
    blocks.push(x, y, z, w, d, h, material, 0);
  }
  function tower(
    x: number,
    y: number,
    w: number,
    d: number,
    h: number,
    style: number,
  ) {
    block(x, y, 0, w + 8, d + 8, 3, 0);
    block(x, y, 3, w, d, h, style);
    block(x, y, h + 3, w + 2, d + 2, 2, 0);
    block(x - w * .18, y + d * .15, h + 5, w * .42, d * .4, 8, 0);
    block(x + w * .23, y - d * .17, h + 5, w * .22, d * .38, 3, 4);
  }
  function tree(x: number, y: number, h: number) {
    block(x, y, 0, 4, 4, 8, 4);
    block(x, y, 7, 16, 16, h * .6, 5);
    block(x, y, 7 + h * .6, 11, 11, h * .4, 6);
  }
  function house(x: number, y: number, color: number) {
    block(x, y, 0, 32, 24, 13, 2);
    for (let j = 0; j < 4; j++) {
      block(x, y, 13 + j * 2, 36, 28 - j * 7, 2, color);
    }
    block(x + 10, y + 5, 17, 4, 5, 7, 0);
  }
  for (let row = 0; row < districts.length; row++) {
    for (let col = -1; col < 5; col++) {
      const x = 75 + col * 150, y = 2350 + row * 150;
      const n = (46 + row * 17 + col * 7 + row * col * 3) % 23;
      const lot = districts[row][col + 1];
      if (lot === " ") continue;
      if (lot === "P") {
        for (
          const [a, b] of [
            [-43, -32],
            [-25, -43],
            [41, 34],
            [30, 44],
            [-42, 17],
            [45, -16],
            [-29, 38],
            [20, -38],
          ]
        ) {
          tree(x + a, y + b, 10 + (n + Math.abs(a)) % 16);
        }
        continue;
      }
      if (lot === "H") {
        const side = (row + col) % 2 === 0 ? 1 : -1;
        house(x - side * 26, y + 21, n % 3 ? 3 : 4);
        house(x + side * 26, y - 20, n % 2 ? 4 : 1);
        if (row > 0 && row < 5 && n % 2 === 0) house(x + side * 24, y + 22, 3);
        tree(x - side * 34, y - 27, 14);
        tree(x - side * 18, y - 34, 21);
        tree(x + 2, y + 37, 12);
        continue;
      }
      if (lot === "W") {
        // Warehouse with skylights and a chimney
        block(x, y, 0, 78, 68, 24, 2);
        block(x, y, 24, 82, 72, 4, 4);
        for (const dx of [-24, 0, 24]) block(x + dx, y, 28, 8, 54, 3, 1);
        block(x + 28, y + 26, 28, 10, 10, 44, 3);
        continue;
      }
      tower(
        x - 15,
        y + 13,
        50 + n % 4 * 5,
        53 + n % 3 * 7,
        32 + (n * 37) % 124,
        1 + n % 3,
      );
      tower(x + 32, y - 26, 26, 40, 18 + n % 5 * 9, 2);
    }
  }
  // Farmsteads with stepped tiled roofs, sheds and grain silos.
  for (
    const [x, y] of [
      [85, 3360],
      [464, 3300],
      [125, 3520],
      [553, 3810],
      [515, 4110],
      [164, 4340],
      [690, 4240],
      [-71, 4060],
    ]
  ) {
    block(x, y, 0, 56, 38, 20, 2);
    for (let i = 0; i < 5; i++) block(x, y, 20 + i * 3, 60, 42 - i * 8, 3, 3);
    block(x - 43, y + 12, 0, 19, 19, 32, 0);
    block(x - 43, y + 12, 32, 21, 21, 5, 4);
    block(x + 14, y - 43, 0, 32, 18, 11, 0);
    block(x + 14, y - 43, 11, 36, 22, 3, 4);
  }
  // Small groves along the highway.
  for (let i = 0; i < 115; i++) {
    const y = 3210 + i * 24,
      x = 300 + 85 * Math.sin((y - 3175) * .007) +
        (i % 2 ? 1 : -1) * (40 + 12 * Math.sin(i * 17) ** 2);
    if (i % 7 < 2) continue;
    const h = 10 + i % 5 * 3;
    tree(x, y, h);
  }
  return new Float32Array(blocks);
}

export const cityShader = `
const lots=array<u32,36>(${
  [...districts.join("")].map((c) => lotTypes.indexOf(c) + "u").join(",")
});
struct Surface{
 @builtin(position) pos:vec4f,
 @location(0) local:vec3f,
 @location(1) @interpolate(flat) face:u32,
 @location(2) @interpolate(flat) material:u32,
 @location(3) elevation:f32
}
fn project(world:vec3f,enemy:bool)->vec4f{
 let ground=vec2f(world.x-camera.y,frame.x-world.y);
 let eye=vec2f(camera.x,select(590.,1080.,world.y>=${tourStart}.));
 // Off-axis perspective keeps the ground registered with gameplay coordinates.
 let w=1.-world.z/650.;
 let clip=(ground-eye+(eye-vec2f(300.,450.))*w)*vec2f(1./300.,-1./450.);
 let depth=select(.94-world.z/select(300.,340.,world.y>=${tourStart}.),.28-world.z/300.,enemy);
 return vec4f(clip*camera.z,depth,w);
}
fn cube(idx:u32)->vec3f{
 let face=idx/6u;
 let corner=array<u32,6>(0,1,2,0,2,3)[idx%6u];
 let u=array<f32,4>(0.,1.,1.,0.)[corner];
 let v=array<f32,4>(0.,0.,1.,1.)[corner];
 var q=vec3f(u,v,1.);
 if(face<2u){q=vec3f(u,f32(face),v);}
 else if(face<4u){q=vec3f(f32(face-2u),u,v);}
 if(face==5u){q.z=0.;}
 return q;
}
@vertex fn building(@builtin(vertex_index) idx:u32,@location(0) base:vec3f,
 @location(1) size:vec3f,@location(2) material:f32,@location(3) angle:f32)->Surface{
 let face=(idx%30u)/6u;
 let local=cube(idx%30u)*size;
 let rot=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle));
 var world=base+vec3f(rot*(local.xy-size.xy*.5),local.z);
 let elevation=world.z;
 // Compress underwater depth into the available range behind the surface.
 world.z=max(world.z,world.z*.42);
 // Project the top and sides onto the street in the direction of sunlight.
 if(idx>=30u){
 world+=vec3f(.43,-.32,0.)*world.z;
 world.z=0.;
 }
 if(material<10. || material>=17.){world.z+=groundLift(base.xy);}
 return Surface(project(world,material>=10. && material<17. && idx<30u),local,select(face,5u,idx>=30u),u32(material),elevation);
}
@fragment fn facade(s:Surface)->@location(0) vec4f{
 if(s.face==5u && (s.material==29u || s.elevation<0.)){discard;}
 if(s.face>=5u){return vec4f(.015,.055,.11,.44);}
 let mat=s.material;
 if(mat>=17u){
 let paint=array<vec3f,22>(
 vec3f(.43,.2,.09),vec3f(1.,.8,.39),vec3f(.87,.53,.19),vec3f(1.,.97,.84),
 vec3f(.03,.88,.78),vec3f(1.,.35,.23),vec3f(.06,.52,.22),vec3f(.51,.8,.16),
 vec3f(.99,.64,.4),vec3f(.17,.08,.06),vec3f(.1,.12,.2),vec3f(1.,.29,.01),
 vec3f(.93,.96,1.),vec3f(.05,.33,.66),vec3f(.48,.76,.94),vec3f(.97,.99,1.),vec3f(.33,.26,.27),
 vec3f(.95,.045,.055),vec3f(1.,.77,.015),vec3f(.045,.05,.09),vec3f(.16,.36,.49),vec3f(.05,.68,.5));
 var color=paint[mat-17u]*array<f32,5>(.73,.94,1.,.56,1.)[s.face];
 if(mat==18u||mat==19u){color*=.87+.16*hash(floor(s.local.xy*vec2f(.55,.12)));}
 if(s.elevation<0.){
 let depth=smoothstep(0.,25.,-s.elevation);
 let tint=mix(color,vec3f(.005,.095,.19),smoothstep(0.,10.,-s.elevation)*.88);
 return vec4f(tint,1.-.34*depth);
 }
 return vec4f(color,select(1.,.42,mat==29u));
 }
 if(mat>=10u){
 let colors=array<vec3f,7>(vec3f(.045,.045,.11),vec3f(.34,.4,.54),vec3f(.81,.88,.92),vec3f(1.,.16,.09),vec3f(1.,.8,.19),vec3f(.47,.59,.25),vec3f(1.));
 let light=array<f32,5>(.42,.8,.91,.48,1.)[s.face];
 return vec4f(colors[mat-10u]*light,1.);
 }
 let palette=array<vec3f,7>(vec3f(.78,.83,.82),vec3f(.33,.65,.74),vec3f(.98,.83,.62),vec3f(.93,.45,.27),vec3f(.15,.31,.4),vec3f(.05,.31,.16),vec3f(.29,.57,.17));
 var c=palette[mat];
 if(s.face==4u){
 if(mat==4u){c+=.24*step(.82,fract(s.local.y*.25));}
 else{c+=.08*noise(s.local.xy*.25);}
 }else{
 let along=select(s.local.x,s.local.y,s.face>=2u);
 let pane=fract(vec2f(along/7.,s.local.z/10.));
 if(mat>0u && mat<4u && pane.x>.13 && pane.y>.22 && pane.y<.9){
 c=mix(vec3f(.035,.14,.23),vec3f(.31,.72,.84),pane.y*.7+.25*noise(s.local.xy*.08));
 }
 c*=array<f32,4>(.52,.92,1.,.66)[s.face];
 }
 return vec4f(c,1.);
}
`;
