// Coordinates shared between the painted course and its legal orders.
// Each column reads from the reeds at the top to the steps at the bottom.
export const lanes=['↓.↑','#★.','↓..','#★↑','↓.#','##.'];
export const tilt=t=>3+2*Number(t.load)-2*t.top+t.foot;
export const canLand=(t,i)=>[[1,2],[0,2],[0,1]][t.bell%3].includes(i);
export const guest=ctx=>ctx.facts.keeper==='watch'?'Eira’s relief':'Eira';
export const chairs=ctx=>['Mara','Nia','Jo',guest(ctx)];
export const directions=['North','East','South','West'];
export const aimed=[2,1,0];
