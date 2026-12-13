import { tourStart } from "./tour.ts";
export const cloudCount = 50, snowCount = 480;
export const weatherShader = `
struct Weather {
 @builtin(position) pos:vec4f,
 @location(0) uv:vec2f,
 @location(1) @interpolate(flat) params:vec3f,
}
@vertex fn sky(@builtin(vertex_index) vertex:u32,@builtin(instance_index) i:u32)->Weather{
 let corner=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[vertex];
 let t=frame.y;
 var p:vec2f;
 var params:vec3f;
 if(i<${cloudCount}u){
 // Sample a moving window of map cells. The higher layer moves faster
 // and catches a crosswind, even during sideways camera movement.
 let high=i>=25u;
 let depth=select(1.19,1.63,high);
 let spacing=select(vec2f(480.,385.),vec2f(620.,540.),high);
 let travel=vec2f(camera.y,-frame.x)*depth+vec2f(select(-10.,17.,high),-4.)*t;
 let cell=floor(travel/spacing)+vec2f(f32(i%5u)-2.,f32(i%25u/5u)-2.);
 let key=cell+select(vec2f(51.,32.),vec2f(18.,62.),high);
 let seed=hash(key);
 let offset=vec2f(hash(key+4.),hash(key+8.));
 let size=(.62+.56*seed)*select(1.,1.37,high);
 let angle=(hash(key+5.)-.5)*.92;
 let rot=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle));
 p=vec2f(300.,450.)+(cell+offset)*spacing-travel+rot*(corner*vec2f(158.,119.)*size);
 params=vec3f(seed,.18+.32*hash(key+6.),0.);
 }else{
 let key=vec2f(f32(i),43.);
 let depth=hash(key);
 let phase=hash(key+3.)*6.283;
 let gust=sin(t*1.24+phase);
 let wind=t*(18.+depth*52.)+24.*gust+18.*sin(t*.71);
 let fall=frame.x*(1.1+depth*.67)+t*(24.+depth*89.);
 let span=vec2f(760.,1120.);
 let center=(fract(vec2f(hash(key+5.),hash(key+8.))+vec2f(wind-camera.y*(1.+depth*.81),fall)/span)-.5)*span+vec2f(300.,450.);
 let r=1.2+depth*depth*3.4;
 p=center+vec2f(corner.x+.26*corner.y,corner.y*1.24)*r;
 let amount=smoothstep(7780.,8100.,frame.x-center.y)*(1.-smoothstep(${
  tourStart - 230
}.,${tourStart}.,frame.x-center.y));
 params=vec3f(depth,amount*(.54+.38*depth)*(.88+.12*gust),1.);
 }
 return Weather(vec4f((p-vec2f(300.,450.))*camera.z*vec2f(1./300.,-1./450.),0.,1.),corner,params);
}
@fragment fn mist(v:Weather)->@location(0) vec4f{
 let seed=v.params.x;
 let opacity=v.params.y;
 if(v.params.z>0.){
 let r=length(v.uv);
 let flake=1.-smoothstep(.36,.92,r);
 return vec4f(mix(vec3f(.38,.67,.93),vec3f(1.),flake),opacity*(1.-smoothstep(.67,1.,r)));
 }
 let q=v.uv*vec2f(158.,119.);
 let n=noise(q*.056+seed*31.+frame.y*.11);
 // Rounded lobes with cool undersides and sunlit tops.
 var height=-2.;
 var edge=100.;
 var shade=100.;
 for(var j=0;j<8;j++){
 let k=f32(j);
 let x=(k-3.5)*21.;
 let y=sin(k*2.4+seed*8.)*11.;
 let radius=24.+(1.-abs(x)/90.)*(21.+14.*sin(seed*15.+k*1.57+frame.y*.26));
 let d=q-vec2f(x,y);
 edge=min(edge,length(d)-radius);
 shade=min(shade,length(d-vec2f(27.,32.))-radius);
 height=max(height,(radius-length(d+vec2f(6.,9.)))/39.);
 }
 let rim=edge+(n-.5)*11.;
 let coverage=1.-smoothstep(-6.,6.,rim);
 let light=height+.32*(n-.5)-q.y*.004;
 var rgb=mix(vec3f(.57,.74,.88),vec3f(.9,.96,1.),smoothstep(-.22,.38,light));
 if(light>.52){rgb=vec3f(1.,.995,.96);}
 let alpha=coverage*opacity*(.79+.21*n);
 let shadow=(1.-smoothstep(-13.,15.,shade))*.32*opacity*(1.-coverage);
 return vec4f((rgb*alpha+vec3f(.03,.11,.23)*shadow)/max(.001,alpha+shadow),alpha+shadow);
}
`;
