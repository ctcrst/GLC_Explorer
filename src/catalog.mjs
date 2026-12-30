import { power } from './power.mjs';
import { driveline } from './driveline.mjs';
import { chassis } from './chassis.mjs';
import { body } from './body.mjs';

// The same keys are used by the plates, the locator, search, links and bookmarks.
export const categories = [
  { name:'发动机与附件', label:'动力', entries:power },
  { name:'变速与四驱', label:'传动', entries:driveline },
  { name:'行驶与控制', label:'底盘', entries:chassis },
  { name:'车身与座舱', label:'车身', entries:body },
].map((g,index)=>({...g,index,keys:g.entries.map(s=>s.key)}));

// Each editorial row: stable ID | name + optional search terms | English | location | use | operation | sources.
export const systems = categories.flatMap(group=>group.entries.map(({rows,...entry})=>({
  ...entry, group:group.index,
  parts:rows.trim().split('\n').map((row,index)=>{
    const [id,heading,en,where,role,how,refs]=row.split('|');
    const [name, alias='']=heading.split('~');
    return {id,system:entry.key,index,name,alias,en,where,role,how,refs:refs.split(',').map(Number)};
  }),
}))).map((s,index)=>({...s,index}));
export const parts = systems.flatMap(s=>s.parts);
export const systemByKey = new Map(systems.map(s=>[s.key,s]));
export const partById = new Map(parts.map(p=>[p.id,p]));
// Control functions have a schematic symbol, not a separate physical unit.
export const actuators = {ets:'abs',esp:'abs',bas:'abs',dsr:'abs',hold:'abs',eco:'starter'};
