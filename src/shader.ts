import { waveShader } from "./wave_models.ts";
import { fighterShader } from "./fighter.ts";
import { terrainShader } from "./terrain.ts";
import { cityShader } from "./city.ts";
export const shader = `
@group(0) @binding(0) var<uniform> frame:vec4f;
@group(0) @binding(1) var<uniform> camera:vec4f;
@vertex fn fullscreen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);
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
@fragment fn ocean(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let uv=(pos.xy/frame.zw-.5)/camera.z+.5;
 let p=vec2f(uv.x*600.+camera.y,frame.x-uv.y*900.);
 let t=frame.y;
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
 return vec4f(c*(1.-.45*dot(uv-.5,uv-.5)),1.);
}
struct Out{@builtin(position) pos:vec4f,@location(0) color:vec4f}
@vertex fn model(@location(0) p:vec2f,@location(1) color:vec4f)->Out{
 return Out(vec4f(p*vec2f(1./300.,-1./450.)+vec2f(-1.,1.),0.,1.),color);
}
@fragment fn paint(in:Out)->@location(0) vec4f{return in.color;}
${cityShader}
${terrainShader}
${fighterShader}
${waveShader}
`;
export async function pipelines(device: GPUDevice, format: GPUTextureFormat) {
  const module = device.createShaderModule({ code: shader });
  const blend: GPUBlendComponent = {
    srcFactor: "src-alpha",
    dstFactor: "one-minus-src-alpha",
  };
  return await Promise.all(
    ["fullscreen", "model", "building", "mountain", "fighter", "wave"].map((
      entryPoint,
      i,
    ) =>
      device.createRenderPipelineAsync({
        layout: "auto",
        depthStencil: {
          format: "depth24plus",
          depthWriteEnabled: i >= 2,
          depthCompare: i >= 2 ? "less" : "always",
        },
        vertex: {
          module,
          entryPoint,
          buffers: i === 5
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
          entryPoint: ["ocean", "paint", "facade", "rock", "paint", "paint"][i],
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
