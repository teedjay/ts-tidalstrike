import { weatherShader } from "./weather.ts";
import { tourShader, tourStart } from "./tour.ts";
import { waveShader } from "./wave_models.ts";
import { fighterShader } from "./fighter.ts";
import { terrainShader } from "./terrain.ts";
import { cityShader } from "./city.ts";
export const shader = `
@group(0) @binding(0) var<uniform> frame:vec4f;
@group(0) @binding(1) var<uniform> camera:vec4f;
@group(0) @binding(3) var<uniform> surge:vec4f;
// Center in map coordinates, normalized loop time and gameplay radius.
fn groundLift(p:vec2f)->f32{
 if(surge.w==0.){return 0.;}
 if(surge.w<0.){
 let d=surge.z-(p.x-surge.x+900.+p.y-surge.y);
 let heights=1.-smoothstep(vec3f(0.),vec3f(73.),abs(vec3f(d)-vec3f(28.,140.,248.)));
 return dot(heights,vec3f(38.,22.,10.))*mix(1.,.62,smoothstep(${tourStart}.-120.,${tourStart}.+120.,p.y));
 }
 let r=distance(p,surge.xy);
 if(r>surge.w+30.){return 0.;}
 let front=surge.z*(surge.w+260.)-10.;
 let offsets=vec3f(front-r)-vec3f(0.,105.,210.);
 let peaks=1.-smoothstep(vec3f(0.),vec3f(52.),abs(offsets));
 let ease=smoothstep(0.,.08,surge.z)*(1.-smoothstep(.85,1.,surge.z));
 let height=dot(peaks,vec3f(26.,21.,17.))*ease*(1.-smoothstep(surge.w-10.,surge.w+30.,r));
 // The steeper city camera already amplifies vertical displacement.
 return height*mix(1.,.65,smoothstep(${tourStart}.-120.,${tourStart}.+120.,p.y));
}
struct Ground{
 @builtin(position) pos:vec4f,
 @location(0) world:vec3f,
 @location(1) slope:f32
}
@vertex fn fullscreen(@builtin(vertex_index) i:u32)->Ground{
 // Keep the original single triangle outside of loops.
 if(surge.w==0.){
 let clip=vec2f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.);
 let map=vec2f(camera.y+300.,frame.x-450.)+clip*vec2f(300.,450.)/camera.z;
 return Ground(vec4f(clip,0.,1.),vec3f(map,0.),0.);
 }
 let cell=i/6u;
 let corner=array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(0,1),vec2f(0,1),vec2f(1,0),vec2f(1,1))[i%6u];
 let p=vec2f(camera.y-84.,frame.x-1026.)+8.*(vec2f(f32(cell%96u),f32(cell/96u))+corner);
 let world=vec3f(p,groundLift(p));
 // Central differences in the sunlight direction keep the lighting smooth
 // across neighboring triangles even while the camera moves.
 let sun=vec2f(4.,5.);
 let slope=(groundLift(p-sun)-groundLift(p+sun))*.078;
 return Ground(project(world,false),world,slope);
}
fn hash(p:vec2f)->f32{
 var v=fract(p.xyx*vec3f(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
fn noise(p:vec2f)->f32{
 let i=floor(p);let f=fract(p);let a=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2f(1,0)),a.x),mix(hash(i+vec2f(0,1)),hash(i+1.),a.x),a.y);
}
fn ripples(p:vec2f,t:f32)->vec3f{
 let n=noise(p*vec2f(.064,.27)+vec2f(t*.33,t*.65));
 let crest=sin(p.y*.59+4.*n+t*2.);
 return vec3f(.76,.95,1.)*(.07*n+.04*crest+.19*smoothstep(.72,.96,n)*smoothstep(.6,1.,crest));
}
@fragment fn ocean(g:Ground)->@location(0) vec4f{
 let p=g.world.xy;
 let uv=(g.pos.xy/frame.zw-.5)/camera.z+.5;
 let lighting=vec3f(.23*g.slope)+vec3f(.045,.25,.33)*smoothstep(6.,24.,g.world.z);
 let t=frame.y;
 if(p.y>=${tourStart}.){return vec4f(metro(p)+lighting,1.);}
 let n=noise(p*.018);let m=noise(p*.065);let h=noise(p*.23);
 var d=2170.-p.y+65.*sin(p.x*.014);
 for(var i=0;i<4;i++){
 let center=vec2f(150.+300.*f32(i%2),700.+400.*f32(i));
 d=min(d,length((p-center)*vec2f(1.,.82))-95.);
 }
 d+=48.*(n-.5)+18.*(m-.5)+5.*(h-.5);
 let wave=noise(p*vec2f(.035,.14)+vec2f(t*.45,t*.8));
 let swell=noise(p*.007+vec2f(0.,t*.1));
 var c=mix(vec3f(.012,.14,.31),vec3f(.01,.49,.62),swell*.72+n*.24);
 c+=vec3f(.0,.09,.11)*(wave-.4)+.48*smoothstep(.84,.99,wave*.76+h*.24);
 c=mix(c,vec3f(.08,.82,.76)+wave*.1,1.-smoothstep(0.,115.,d));
 c+=.48*(1.-smoothstep(0.,3.,abs(d-8.-4.*sin(t*2.+n*6.))))*m;
 if(d<4.){c=mix(vec3f(.96,.79,.49),vec3f(.85,1.,.91),smoothstep(-4.,3.,d))+h*.06;}
 if(d< -13.){
 c=mix(vec3f(.03,.22,.16),vec3f(.47,.72,.23),n*.5+m*.38+h*.25);
 let grove=noise(p*.11);
 c*=.73+.38*smoothstep(.32,.54,grove)+.17*m;
 if(p.y>500. && p.y<2100.){
 let island=round((p.y-700.)/400.);
 let q=p-vec2f(150.+300.*f32(i32(island)%2),700.+400.*island);
 let path=min(abs(q.y+67.-.00584*q.x*q.x)+max(0.,abs(q.x)-41.),abs(length(q*vec2f(1.,.84))-43.));
 c=mix(c,vec3f(.89,.74,.45)+h*.08,1.-smoothstep(2.,6.,path+n*2.));
 }
 if(p.y>2180.&&p.y<6100.){c=neighborhood(p,c,t);}
 if(p.y>5650.){c=mix(c,distantLand(p),smoothstep(5650.,6100.,p.y));}
 }
 return vec4f(c*(1.-.45*dot(uv-.5,uv-.5))+lighting,1.);
}
struct Out{@builtin(position) pos:vec4f,@location(0) color:vec4f}
@vertex fn model(@location(0) p:vec2f,@location(1) color:vec4f)->Out{
 return Out(vec4f(p*vec2f(1./300.,-1./450.)+vec2f(-1.,1.),0.,1.),color);
}
@fragment fn paint(in:Out)->@location(0) vec4f{return in.color;}
${cityShader}
${tourShader}
@vertex fn monument(@builtin(vertex_index) i:u32,@location(0) base:vec4f,@location(1) size:vec4f,@location(2) tint:vec4f)->Out{
 let idx=i%36u;
 let v=bankPart((cube(idx)-.5)*size.xyz,-size.w);
 let c=cos(base.w);let s=sin(base.w);
 let yaw=mat2x2f(c,s,-s,c);
 var world=base.xyz+vec3f(yaw*v.xy,v.z);
 let normals=array<vec3f,6>(vec3f(0,-1,0),vec3f(0,1,0),vec3f(-1,0,0),vec3f(1,0,0),vec3f(0,0,1),vec3f(0,0,-1));
 let n=bankPart(normals[idx/6u],-size.w);
 let light=dot(vec3f(yaw*n.xy,n.z),vec3f(-.55,.4,.86));
 var color=vec4f(tint.rgb*(.68+.4*light),1.);
 if(i>=36u){
 world+=vec3f(.47,-.31,0.)*world.z;
 world.z=0.;
 color=vec4f(.04,.07,.17,.37);
 }
 world.z+=groundLift(base.xy);
 return Out(project(world,false),color);
}
${terrainShader}
${fighterShader}
${waveShader}
${weatherShader}
`;
export async function pipelines(device: GPUDevice, format: GPUTextureFormat) {
  const module = device.createShaderModule({ code: shader });
  const blend: GPUBlendComponent = {
    srcFactor: "src-alpha",
    dstFactor: "one-minus-src-alpha",
  };
  return await Promise.all(
    [
      "fullscreen",
      "model",
      "building",
      "mountain",
      "fighter",
      "wave",
      "monument",
      "sky",
    ].map((
      entryPoint,
      i,
    ) =>
      device.createRenderPipelineAsync({
        layout: "auto",
        depthStencil: {
          format: "depth24plus",
          depthWriteEnabled: i >= 2 && entryPoint !== "sky",
          depthCompare: i >= 2 && entryPoint !== "sky" ? "less" : "always",
        },
        vertex: {
          module,
          entryPoint,
          buffers: i === 5 || i === 6
            ? [{
              arrayStride: 48,
              stepMode: "instance",
              attributes: [
                { shaderLocation: 0, format: "float32x4", offset: 0 },
                { shaderLocation: 1, format: "float32x4", offset: 16 },
                { shaderLocation: 2, format: "float32x4", offset: 32 },
              ],
            }]
            : i === 2 || i === 4
            ? [{
              arrayStride: 32,
              stepMode: "instance",
              attributes: [
                { shaderLocation: 0, format: "float32x3", offset: 0 },
                { shaderLocation: 1, format: "float32x3", offset: 12 },
                { shaderLocation: 2, format: "float32", offset: 24 },
                { shaderLocation: 3, format: "float32", offset: 28 },
              ],
            }]
            : i === 1
            ? [{
              arrayStride: 12,
              attributes: [{
                shaderLocation: 0,
                format: "float32x2",
                offset: 0,
              }, { shaderLocation: 1, format: "unorm8x4", offset: 8 }],
            }]
            : [],
        },
        fragment: {
          module,
          entryPoint: [
            "ocean",
            "paint",
            "facade",
            "rock",
            "paint",
            "paint",
            "paint",
            "mist",
          ][i],
          targets: [{
            format,
            blend: i
              ? {
                color: blend,
                alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
              }
              : undefined,
          }],
        },
      })
    ),
  );
}
