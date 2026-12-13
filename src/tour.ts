export const cities = ["London", "Paris", "New York", "Rome"];
export const tourStart = 12300, cityLength = 1600;
export const cityStarts = cities.map((_, i) => tourStart + i * cityLength);
export const tourEnd = tourStart + cities.length * cityLength + 490;

// Local coordinates keep the artwork and the ground plan aligned in each city.
export const tourShader = `
fn metro(p:vec2f)->vec3f{
 let d=p.y-${tourStart}.;
 let i=i32(floor(d/${cityLength}.));
 let y=d-floor(d/${cityLength}.)*${cityLength}.;
 let q=vec2f(p.x,y);
 let noiseValue=noise(q*.024);
 let grain=noise(q*.25);
 let wave=noise(q*vec2f(.03,.18)+frame.y*.6);
 let water=vec3f(.035,.23,.36)+vec3f(.03,.15,.22)*(noiseValue+wave*.5)+.24*smoothstep(.81,.99,wave);
 if(i<0||i>3){return water;}
 let grass=vec3f(.16,.42,.22)+vec3f(.18,.22,.09)*noiseValue+grain*.055;
 let grid=abs(fract(q/100.+.5)-.5)*100.;
 let stone=array<vec3f,4>(vec3f(.71,.64,.54),vec3f(.86,.78,.64),vec3f(.52,.59,.63),vec3f(.87,.71,.53))[i];
 var c=mix(stone,grass,smoothstep(.42,.65,noiseValue));
 var road=min(grid.x,grid.y);
 var river=abs(y-800.-48.*sin((p.x-300.)*.009))-94.;
 if(i==0){
 let garden=length((q-vec2f(363.,1150.))*vec2f(.87,1.1));
 if(garden<140.){c=grass;road=50.;if(abs(garden-94.)<5. || grid.x<4.){c=stone;}}
 if(abs(p.x-220.)<175. && abs(y-400.)<86.){road=50.;c=stone;}
 }
 if(i==1){
 let spoke=q-vec2f(400.,1200.);
 road=min(road,abs(abs(spoke.x)-abs(spoke.y))*.7);
 road=min(road,abs(length(spoke)-115.));
 if(length(spoke)<92.){c=stone;road=50.;}
 if(abs(p.x-105.)<110.&&abs(y-1070.)<105.){c=stone;road=50.;}
 let lawn=abs(q-vec2f(230.,410.));
 if(lawn.x<123. && lawn.y<208.){
 c=grass;road=50.;
 if(lawn.x<7.||abs(lawn.x-96.)<5.||lawn.y<7.||abs(lawn.y-170.)<5.){c=stone;}
 }
 }
 if(i==2){
 river=y-640.-50.*sin(p.x*.019);
 if(abs(p.x-150.)<103.&&abs(y-1180.)<210.){
 c=grass;road=50.;
 if(abs(p.x-150.+42.*sin(y*.029))<5.||abs(y-1130.)<4.){c=stone;}
 if(length((q-vec2f(133.,1250.))*vec2f(1.,.74))<41.+noiseValue*14.){c=water;}
 }
 }
 if(i==3){
 let arena=length(q-vec2f(300.,430.));
 road=min(road,abs(arena-172.));
 if(arena<156.){road=50.;c=stone*(.89+.1*noiseValue);}
 if(abs(p.x-210.)<100.&&abs(y-1150.)<120.){c=stone;road=50.;}
 river=abs(y-800.+60.*sin((p.x-300.)*.012))-61.;
 }
 if(road<15.){c=stone;}
 if(road<10.){c=mix(vec3f(.21,.23,.26),stone,select(.07,.46,i==3));}
 if(road<.85&&fract((q.x+q.y)/18.)>.5){c=stone;}
 if(river<7.){c=stone;}
 if(river<0.){c=water;}
 if(i==2 && y<650.){
 if(abs(p.x-450.)<100. && y<205.+15.*noiseValue){c=stone;}
 let delta=q-vec2f(208.,394.);
 let shore=length(delta)-98.-10.*sin(8.*atan2(delta.y,delta.x));
 if(shore<6.){c=stone;}
 if(shore<0.){c=grass;}
 }
 let edge=min(y,1600.-y)+noiseValue*38.-20.;
 if(edge<56.){c=mix(water,grass,smoothstep(12.,52.,edge));}
 return c+grain*.035;
}
`;
