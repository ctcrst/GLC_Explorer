// Small vocabulary for the illustrated plates. Coordinates are in drawing units, not service dimensions.
export const ink='#293e4b',dark='#344c59',pale='#e3ecef',white='#f9fbfc',silver='#a5bac5',teal='#007978',cold='#2584aa',hot='#c25a2c',gold='#c69743',rubber='#25333c';
export const metal='url(#metal)',steel='url(#steel)',cut='url(#cut)',brass='url(#brass)',glass='url(#glass)',shade='url(#shade)';
export const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const gradient=(id,colors,vert=false)=>`<linearGradient id="${id}" ${vert?'x2="0" y2="1"':''}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
export const defs=`<defs>
${gradient('metal',['#7793a4','#cedce2','#f8fbfb','#bbced5','#97b0bc'])}
${gradient('steel',['#778f9d','#d8e5e9','#fff','#b5c6cf','#788f9c'],true)}
${gradient('brass',['#a8552d','#e69554','#ffe4b0','#eaad68','#bb6a35'])}
${gradient('glass',['#e1f3f6','#a0c6d1','#779fae'],true)}
${gradient('shade',['#f0f5f6','#bdcfd8','#78929f'],true)}
<pattern id="cut" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path fill="#e0e9ed" stroke="none" d="M0 0H7V7H0Z"/><path stroke="#91aab5" stroke-width="1.8" d="M0 0V7"/></pattern>
</defs>`;
const pen=(f,s,w)=>`fill="${f}" stroke="${s}" stroke-width="${w}"`;
export const path=(d,f='none',s=ink,w=2,extra='')=>`<path d="${d}" ${pen(f,s,w)} ${extra}/>`;
export const line=(d,s=ink,w=2,extra='')=>path(d,'none',s,w,extra);
export const circle=(x,y,r,f=metal,s=ink,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" ${pen(f,s,w)}/>`;
export const rect=(x,y,w,h,r=3,f=metal,s=ink,sw=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${pen(f,s,sw)}/>`;
export const g=(x,y,content,rotate=0,scale=1)=>`<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">${content}</g>`;
export const txt=(x,y,t,size=15,c=dark,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="550" fill="${c}" stroke="none">${t}</text>`;
export const rad=(n,content,angle=0)=>repeat(n,i=>`<g transform="rotate(${angle+i*360/n})">${content}</g>`);
export const axis=(d)=>line(d,'#829ca9',1.2,'stroke-dasharray="13 3 2 3"');
export const pin=(x,y,r=7)=>circle(x,y,r,steel)+circle(x,y,r*.46,dark,white,1);
export const arrow=(x,y,a,c=teal,k=1)=>g(x,y,path('M-8 -7L6 0 -8 7 -5 0Z',c,c,1),a,k);
export const pipe=(d,c=teal,w=9)=>line(d,ink,w+3)+line(d,c,w)+line(d,'#ffffff50',w*.28);
export const rod=(x,y,u,v,w=12,f=steel)=>line(`M${x} ${y}L${u} ${v}`,ink,w+4)+line(`M${x} ${y}L${u} ${v}`,f,w)+pin(x,y,w*.72)+pin(u,v,w*.72);
export function gear(x,y,r,n=20,f=steel){
  const points=Array.from({length:n*4},(_,i)=>{
    const a=i*2*Math.PI/(4*n),d=i%4<2?r:r*(1-2.5/n);
    return `${(Math.cos(a)*d).toFixed(1)} ${(Math.sin(a)*d).toFixed(1)}`;
  });
  return g(x,y,path(`M${points.join('L')}Z`,f)+circle(0,0,r*.68,'none',ink,1.4)+pin(0,0,r*.34));
}
export const fan=(x,y,r,n=7,f=metal)=>g(x,y,circle(0,0,53,dark)+circle(0,0,48,pale)+rad(n,path('M-8-6Q-27-32 -13-43Q4-50 14-42Q-4-31 6-8Z',f,ink,1.5))+pin(0,0,11),0,r/53);
export const fins=(x,y,w,h,count=12,f=metal)=>rect(x,y,w,h,5,f)+rect(x+7,y+7,w-14,h-14,2,dark)+repeat(count,i=>line(`M${x+10+i*(w-20)/(count-1)} ${y+9}v${h-18}`,silver,2))+repeat(Math.ceil(h/12),i=>line(`M${x+6} ${y+7+i*11}h${w-12}`,ink,1));
export function spring(x,y,w,h,turns=7,c=hot){
  return g(x,y,repeat(turns,i=>line(`M${-w/2} ${i*h/turns}l${w} ${h/(turns*2)}`,ink,6)+line(`M${w/2} ${(i+.5)*h/turns}l${-w} ${h/(turns*2)}`,ink,8)+line(`M${w/2} ${(i+.5)*h/turns}l${-w} ${h/(turns*2)}`,c,5)));
}
export const piston=(x,y,k=1)=>g(x,y,path('M-42-37H42V33H21Q0 10-21 33H-42Z',metal)+path('M-42-37H42V-29H-42Z',steel)+[-25,-18,-9].map((h,i)=>rect(-43,h,86,i===2?6:3,1,i===2?brass:dark,ink,1)).join('')+circle(0,12,13,steel)+pin(0,12,8),0,k);
export const wheel=(x,y,r)=>g(x,y,circle(0,0,50,rubber)+circle(0,0,45,'none','#627580',1)+circle(0,0,35,steel)+circle(0,0,31,ink)+circle(0,0,25,silver)+rad(5,path('M-6 0L-12-30L-6-31L0-15L6-31L12-30L6 0Z',metal,ink,1.2))+pin(0,0,8),0,r/50);
export const tread=(x,y,w,h)=>rect(x,y,w,h,w*.19,rubber)+repeat(3,i=>line(`M${x+w*(i+1)/4} ${y+4}v${h-8}`,'#728692',1.4))+repeat(8,i=>line(`M${x+4} ${y+8+i*(h-18)/7}l${w/4} 4M${x+w-4} ${y+8+i*(h-18)/7}l${-w/4} 4`,'#8497a1',1.2));
export const field=(x,y,w,h)=>rect(x,y,w,h,14,'#eff5f7','#a5bac5',1.2);
export const wrap=content=>`<g stroke-linecap="round" stroke-linejoin="round">${content}</g>`;
