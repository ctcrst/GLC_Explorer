import {defs,wrap} from './draft.mjs';

export const pane=(art,h=396)=>`<svg role="img" aria-label="交互原理图，图像随下方参数变化" viewBox="0 0 760 ${h}">${defs}${wrap(art)}</svg>`;
export const fmt=(x,n=1)=>Number(x.toFixed(n)).toString();
