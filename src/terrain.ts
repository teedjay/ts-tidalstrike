import { tourStart } from "./tour.ts";
import { expeditionShader } from "./expedition.ts";
import { lakeDistances } from "./lakes.ts";
import { vent } from "./effects.ts";
// A 20-unit triangulated grid. Only the strip crossing the viewport is drawn.
export const terrainShader = `
${expeditionShader}
fn neighborhood(p:vec2f,grass:vec3f,t:f32)->vec3f{
 let cell=(p-vec2f(-150.,2275.))/150.;
 let local=(fract(cell)-.5)*150.;
 let index=clamp(vec2i(floor(cell)),vec2i(0),vec2i(5));
 let lot=lots[index.y*6+index.x];
 var c=grass;
 if(p.y>2850.){c=country(p,grass,t);}
 if(p.y>2275. && p.y<3175. && lot>0u){
 let edge=max(abs(local.x),abs(local.y));
 let inside=1.-smoothstep(49.,71.,edge);
 if(lot==1u){
 // Curved footpaths through the lawn, with a pond at their crossing.
 let style=(index.y+2*index.x)%3;
 let pool=length(local*vec2f(.86,1.15))+1.4*sin(local.y*.4);
 let path=min(abs(local.x-8.*sin(local.y*.07)),abs(local.y-9.*sin(local.x*.07)));
 var lawn=vec3f(.34,.65,.21)+grass*.29;
 if(path<2.8||abs(pool-23.)<2.8){lawn=vec3f(.94,.82,.55);}
 if(style==1){lawn=mix(vec3f(.24,.54,.21),vec3f(.46,.71,.23),step(.5,fract(local.x*.057)));if(abs(local.x)<3. || abs(local.y)<3.){lawn=vec3f(.81,.76,.57);}}
 else if(style==2){if(abs(local.x)<19. && abs(local.y)<31.){lawn=vec3f(.12,.45,.38);if(abs(local.x)>16. || abs(local.y)>28. || abs(local.y)<1. || abs(abs(local.y)-16.)<.9){lawn=vec3f(.96,.94,.79);}}}
 else if(pool<18.){lawn=mix(vec3f(.03,.42,.58),vec3f(.2,.82,.77),smoothstep(7.,18.,pool))+ripples(p,t);}
 c=mix(c,lawn,inside);
 }else if(lot==2u){
 var lawn=vec3f(.34,.55,.18)+grass*.34;
 if(abs(local.y)<2.5 || (abs(abs(local.x)-26.)<3. && abs(local.y)<28.)){lawn=vec3f(.8,.73,.57);}
 c=mix(c,lawn,inside);
 }
 }
 // Side streets narrow to lanes at different distances from the city center.
 let grid=75.-abs(local);
 let laneX=round(p.x/150.);
 let limits=cos(laneX*2.4);
 let north=3100.+145.*limits;
 let south=2275.+60.*sin(laneX*3.7);
 let endDistance=max(0.,max(south-p.y,p.y-north));
 let longitudinal=1.-.28*smoothstep(30.,100.,abs(p.y-2680.)-240.);
 let blocks=smoothstep(2240.,2450.,p.y)*(1.-smoothstep(2880.+80.*sin(p.x*.009),3170.+80.*sin(p.x*.009),p.y));
 let main=1.-smoothstep(3140.,3175.,p.y);
 let widthX=select(17.*longitudinal,23.*main*smoothstep(2220.,2310.,p.y),laneX==2.);
 let widthY=18.*blocks;
 let side=select(length(vec2f(grid.x,endDistance)),grid.x,laneX==2.)-widthX;
 let crossRoad=grid.y-widthY;
 let width=select(widthY,widthX,side<crossRoad);
 let road=min(side,crossRoad);
 if(width>0. && p.y<3310.){
 let pavement=vec3f(.21,.25,.28)+noise(p*.23)*.045;
 let surface=mix(pavement,vec3f(.65,.66,.58),smoothstep(-.6,.6,road));
 c=mix(c,surface,smoothstep(0.,5.,width)*(1.-smoothstep(width*.24,width*.34,road)));
 if(road<0. && road+width<1. && width>10. && fract((p.x+p.y)/22.)>.45 && max(grid.x,grid.y)>24.){c=vec3f(.98,.81,.44);}
 }
 if(p.y>3100.){let r=abs(p.x-highway(p.y));let shoulder=1.-smoothstep(28.,30.,r);let link=mix(vec3f(.2,.24,.26),vec3f(.69,.59,.4),step(23.,r));c=mix(c,link,shoulder*smoothstep(3100.,3140.,p.y));if(abs(r-20.)<1. || (r<1.4 && fract(p.y/28.)<.53)){c=vec3f(.98,.87,.61);}}
 return c;
}
fn highway(y:f32)->f32{return 300.+85.*sin(max(0.,y-3175.)*.007);}
fn lake(p:vec2f)->f32{
 return min(${lakeDistances[0]},min(${lakeDistances[1]},${
  lakeDistances[2]
}))+37.*(noise(p*.016)-.5);
}
fn country(p:vec2f,grass:vec3f,t:f32)->vec3f{
 var c=grass;
 let water=lake(p);
 let drift=115.*sin(p.x*.012)+130.*(noise(p*.006)-.5);
 let farmland=smoothstep(2890.,3400.,p.y+drift)*(1.-smoothstep(4070.,4520.,p.y+drift));
 if(farmland>0.){
 let field=(p+vec2f(18.*sin(p.y*.007),26.*sin(p.x*.009)))/vec2f(142.,122.);
 let seed=hash(floor(field));
 let crops=array<vec3f,5>(vec3f(.88,.66,.24),vec3f(.47,.67,.18),vec3f(.69,.43,.23),vec3f(.28,.5,.16),vec3f(.78,.76,.34));
 let border=min(fract(field),1.-fract(field));
 let rows=select(p.x,p.y,seed>.5);
 if(min(border.x,border.y)>.033){
 c=crops[u32(seed*5.)]*(.82+.18*step(.45,fract(rows*.13)))+grass*.22;
 }
 if(border.y<.018){c=vec3f(.67,.54,.34);}
 }
 c=mix(grass,c,farmland);
 if(water<13.){c=mix(vec3f(.88,.8,.52),grass,smoothstep(0.,13.,water));}
 if(water<0.){
 c=mix(vec3f(.04,.26,.44),vec3f(.08,.74,.71),smoothstep(-60.,0.,water));
 let swell=noise(p*.024+vec2f(t*.09,-t*.14));
 let ripple=noise(p*vec2f(.042,.24)+vec2f(t*.3,swell*1.9-t*.62));
 let glint=smoothstep(.78,.96,ripple)*smoothstep(.36,.74,swell);
 c+=.12*ripple+.055*swell+vec3f(.56,.65,.66)*glint;
 let edge=water+1.4*sin(t*2.+swell*12.);
 c+=.34*smoothstep(-4.,-1.,edge);
 c+=.12*(1.-smoothstep(0.,1.8,abs(edge+9.+sin(t*2.4)*3.)))*swell;
 }
 return c;
}
const volcano=vec2f(${vent.x}.,${vent.d}.);
struct Ridge{
 @builtin(position) pos:vec4f,
 @location(0) world:vec3f,
 @location(1) lift:f32
}
@vertex fn mountain(@builtin(vertex_index) i:u32)->Ridge{
 let cell=i/6u;
 let corner=array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(0,1),vec2f(0,1),vec2f(1,0),vec2f(1,1))[i%6u];
 let p=(vec2f(f32(cell%54u)-12.,floor(frame.x/20.)-51.+f32(cell/54u))+corner)*20.;
 let ridge=abs(p.x-highway(p.y));
 let mask=smoothstep(46.,156.,ridge)*smoothstep(16.,100.,lake(p));
 let rough=noise(p*.007)*.71+noise(p*.016)*.24+hash(p)*.05;
 let hills=smoothstep(0.,1.,1.-length((p-vec2f(590.,3530.))/190.))+
 smoothstep(0.,1.,1.-length((p-vec2f(40.,4220.))/168.));
 let range=smoothstep(4240.,4630.,p.y+130.*sin(p.x*.012));
 let z=mask*(hills*85.+range*min(230.,max(0.,rough-.17)*310.));
 let radial=distance(p,volcano);
 let cone=max(0.,${vent.z}.+27.*smoothstep(17.,45.,radial)-max(0.,radial-45.)*1.05);
 let height=mix(cone,z,smoothstep(112.,207.,radial));
 var elevation=height;
 if(p.y>5650.){elevation=mix(height,expeditionHeight(p,rough),smoothstep(5650.,6100.,p.y));}
 let lift=groundLift(p);
 let world=vec3f(p,elevation+lift);
 return Ridge(project(world,false),world,lift);
}
@fragment fn rock(r:Ridge)->@location(0) vec4f{
 let normal=normalize(cross(dpdx(r.world),dpdy(r.world)));
 let light=dot(normal*sign(normal.z),normalize(vec3f(-.65,.5,.85)));
 let z=r.world.z-r.lift;
 let crest=vec3f(.045,.25,.33)*smoothstep(6.,24.,r.lift);
 if(r.world.y>=${tourStart}.){discard;}
 if(z<1.){discard;}
 var c=mix(vec3f(.13,.42,.22),vec3f(.56,.67,.25),smoothstep(10.,88.,z));
 if(z>92.){c=vec3f(.5,.49,.44);}
 if(z>135.){c=vec3f(.57,.61,.64);}
 if(z>166.){c=vec3f(.92,.97,1.);}
 let q=r.world.xy-volcano;
 let radius=length(q);
 if(radius<185.){
 let striation=noise(q*.045);
 let basalt=mix(vec3f(.18,.12,.17),vec3f(.44,.32,.3),striation);
 c=mix(basalt,c,smoothstep(100.,185.,radius));
 let angle=atan2(q.y,q.x);
 let flow=abs(sin(angle*4.+sin(radius*.09)*.31+striation*.43))*radius;
 let heat=max(1.-smoothstep(22.,35.,radius+striation*5.),(1.-smoothstep(2.,7.,flow))*(1.-smoothstep(76.,151.,radius+20.*sin(angle*9.))));
 let lava=mix(vec3f(1.,.13,.01),vec3f(1.,.89,.16),.5+.5*sin(radius*.18-frame.y*5.+striation*6.));
 c=mix(c,lava,heat);
 if(heat>.65){return vec4f(lava,1.);}
 }
 var surface=c*(.52+.17*floor(clamp(light,0.,1.)*4.));
 if(r.world.y>5650.){surface=mix(surface,expeditionRock(r.world.xy,z,light),smoothstep(5650.,6100.,r.world.y));}
 return vec4f(surface+crest,1.);
}
`;
