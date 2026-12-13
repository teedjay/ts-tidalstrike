// Both effects move the finished scene, including aircraft and debris.
// The HTML instruments stay still and legible above the playfield.
const shader = `
@group(0) @binding(0) var scene:texture_2d<f32>;
@group(0) @binding(1) var linearSampler:sampler;
@group(0) @binding(2) var<uniform> surge:vec4f;
@group(0) @binding(3) var<uniform> camera:vec4f;
struct ScreenVertex {
 @builtin(position) pos:vec4f,
 @location(0) uv:vec2f,
}
@vertex fn screen(@builtin(vertex_index) i:u32)->ScreenVertex{
 let clip=vec2f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.);
 let phase=camera.w;
 let looping=surge.w>200.;
 let t=select(phase,phase*2.6,looping);
 // A fast kick and damped aftershocks. Crop just enough to hide the edges.
 let decay=1.-phase;
 let rumble=(.46+.54*decay*decay)*(1.-smoothstep(.78,1.,phase));
 let strength=select(decay*decay,2.2*rumble,looping)*smoothstep(0.,.045,t);
 let kick=vec2f(7.*sin(33.*t)+3.*sin(61.*t),9.*sin(42.*t)+4.*sin(24.*t));
 let uv=clip*vec2f(.5,-.5)*(1.-.035*strength)+.5+kick*strength/vec2f(600.,900.);
 return ScreenVertex(vec4f(clip,0.,1.),uv);
}
fn hash(p:vec2f)->f32{
 return fract(sin(dot(p,vec2f(12.9898,78.233)))*43758.54);
}
@fragment fn breaker(v:ScreenVertex)->@location(0) vec4f{
 let uv=v.uv;
 if(surge.w>=0.){return textureSampleLevel(scene,linearSampler,uv,0.);}
 let p=uv*vec2f(600.,900.);
 let along=p.x+p.y;
 let t=surge.z;
 let drift=sin(along*.034+t*.017)*9.+sin(along*.081-t*.012)*5.;
 let s=t-(p.x+900.-p.y)+drift;
 let wake=smoothstep(-44.,18.,s)*(1.-smoothstep(20.,334.,s));
 let ripple=sin(s*.058)*wake;
 let wave=vec2f(-1.,1.)*(ripple*13.+wake*6.)+vec2f(1.,1.)*sin(along*.034+s*.025)*wake*5.;
 let source=textureSample(scene,linearSampler,uv+wave/vec2f(600.,900.)).rgb;
 let water=mix(vec3f(.01,.12,.46),vec3f(.04,.88,.94),.5+.5*cos(s*.058));
 var color=mix(source,source*.48+water*.76,wake*.88);
 let cell=floor(vec2f(along*.14,s*.17));
 let grain=hash(cell);
 let crest=1.-smoothstep(3.,17.,abs(s+grain*13.-5.));
 let curl=1.-smoothstep(8.,65.,abs(s-22.));
 let streak=1.-smoothstep(.72,1.,cos(s*.058+grain*.25));
 let spray=step(.83,grain)*(1.-smoothstep(0.,55.,abs(s+7.)));
 color+=vec3f(.1,.65,.92)*(curl*.56+wake*(1.-streak)*.45);
 let foam=max(spray,max(crest,step(.6,grain)*curl));
 return vec4f(mix(color,vec3f(.91,1.,1.),foam),1.);
}
`;
export async function createScreenEffects(
  device: GPUDevice,
  format: GPUTextureFormat,
  canvas: { width: number; height: number },
  surge: GPUBuffer,
  camera: GPUBuffer,
) {
  const module = device.createShaderModule({ code: shader });
  const pipeline = await device.createRenderPipelineAsync({
    layout: "auto",
    vertex: { module, entryPoint: "screen" },
    fragment: { module, entryPoint: "breaker", targets: [{ format }] },
  });
  const view = device.createTexture({
    format,
    size: [canvas.width, canvas.height],
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  }).createView();
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: view },
      {
        binding: 1,
        resource: device.createSampler({
          minFilter: "linear",
          magFilter: "linear",
        }),
      },
      { binding: 2, resource: { buffer: surge } },
      { binding: 3, resource: { buffer: camera } },
    ],
  });
  return {
    view,
    draw(encoder: GPUCommandEncoder, target: GPUTextureView) {
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: target, loadOp: "clear", storeOp: "store" }],
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
      pass.draw(3);
      pass.end();
    },
  };
}
