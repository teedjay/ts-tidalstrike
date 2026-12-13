// Forward is +Y, dorsal is +Z. Each part is a closed solid so the underside
// and engine nozzles remain visible through a full pitch rotation.
export function fighterBlocks() {
  const parts: number[] = [];
  const ink = 0,
    blue = 1,
    ice = 2,
    white = 3,
    red = 4,
    gold = 5,
    glass = 6,
    glow = 7;
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: number,
  ) {
    parts.push(x, y, z, w, d, h, color, 0);
  }
  for (const side of [-1, 1]) {
    // Swept stepped wings, with orange tips and blue underside stripes.
    for (let i = 0; i < 6; i++) {
      const x = side * (9 + i * 5), y = 4 - i * 4, d = 34 - i * 3;
      part(x, y, 0, 6, d, 5, ink);
      part(x, y, 3, 5, d - 5, 2, i > 3 ? red : i === 3 ? blue : ice);
      part(x, y + d / 2 - 4, 4.5, 5, 3, 1, i > 3 ? gold : white);
      part(x, y, -3, 5, d - 6, 2, i > 3 ? red : blue);
    }
    part(side * 34, -10, 0, 6, 23, 7, ink);
    part(side * 34, -9, 4, 4, 17, 3, red);
    part(side * 34, -3, 6, 4, 5, 2, gold);
    const x = side * 14;
    part(x, -6, 0, 13, 42, 14, ink);
    part(x, -5, 6, 9, 32, 5, blue);
    part(x, -2, 9, 7, 22, 3, white);
    part(x, 9, 9, 7, 9, 4, red);
    part(x, -19, 10, 5, 14, 9, red);
    part(x, -21, 15, 5, 7, 2, gold);
    part(x, -12, -7, 8, 20, 3, ice);
    part(x, -26, 0, 10, 6, 10, blue);
    part(x, -29, 0, 8, 2, 8, glass);
    part(x, -35, 0, 7, 12, 6, glow);
    part(x, -44, 0, 4, 9, 3, glow);
  }
  part(0, 0, 0, 19, 48, 16, ink);
  part(0, 22, 0, 13, 23, 11, ink);
  part(0, 34, 0, 7, 12, 7, ink);
  part(0, 2, 8, 15, 39, 5, ice);
  part(0, 22, 6, 9, 20, 4, white);
  part(0, 33, 4, 4, 10, 3, red);
  part(0, 5, 11, 13, 23, 4, ink);
  part(0, 6, 14, 9, 17, 4, glass);
  part(-2, 9, 16, 4, 8, 2, white);
  part(0, -15, 11, 9, 11, 3, red);
  part(0, -15, 13, 3, 9, 2, gold);
  part(0, 3, -8, 13, 34, 4, ice);
  part(0, 8, -11, 7, 19, 3, red);
  part(0, 9, -13, 3, 11, 2, gold);
  return new Float32Array(parts);
}

export const fighterShader = `
struct Pose{center:vec2f,pitch:f32,bank:f32,scale:f32,flash:f32}
@group(0) @binding(2) var<uniform> pose:Pose;
fn orient(v:vec3f)->vec3f{
 let b=pose.bank;let a=pose.pitch;
 let x=v.x*cos(b)+v.z*sin(b);
 let z=v.z*cos(b)-v.x*sin(b);
 return vec3f(x,v.y*cos(a)-z*sin(a),v.y*sin(a)+z*cos(a));
}
@vertex fn fighter(@builtin(vertex_index) i:u32,@location(0) center:vec3f,
 @location(1) size:vec3f,@location(2) color:f32)->Out{
 let face=i/6u;
 var p=center+(cube(i)-.5)*size;
 if(color==7.){p.y-=(-p.y-29.)*(.18+.16*sin(frame.y*48.));}
 let v=orient(p);
 let w=1.-v.z/310.;
 let xy=(pose.center-vec2f(300.,450.))*vec2f(1.,-1.)*w+v.xy*pose.scale;
 let normals=array<vec3f,6>(vec3f(0,-1,0),vec3f(0,1,0),vec3f(-1,0,0),vec3f(1,0,0),vec3f(0,0,1),vec3f(0,0,-1));
 let light=dot(orient(normals[face]),normalize(vec3f(-.55,.44,.82)));
 let ramp=select(select(.38,.68,light>.08),1.,light>.52);
 let palette=array<vec3f,8>(vec3f(.035,.045,.13),vec3f(.12,.29,.62),vec3f(.68,.83,1.),vec3f(1.),vec3f(1.,.19,.075),vec3f(1.,.81,.12),vec3f(.05,.85,1.),vec3f(.49,1.,1.));
 let rgb=palette[u32(color)]*select(ramp,1.,color>=6.);
 return Out(vec4f(xy/vec2f(300.,450.),.09-v.z*.0015,w),vec4f(mix(rgb,vec3f(1.),pose.flash),1.));
}
`;
