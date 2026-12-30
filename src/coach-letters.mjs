// Single-line dies in a 6 × 8 grid. Map the coordinates onto the stamping
// surface so neither the tyre legend nor the rear lettering ever faces the camera.
const strokes={
  '0':['105061675818070110'],
  '1':['163830','1050'],
  '2':['0618586765530060'],
  '3':['08185867655424','44536361501001'],
  '4':['50580363'],
  '5':['680804546361501001'],
  '6':['675818070110506163541403'],
  '7':['086820'],
  '8':['14546567581807051403011050616354'],
  '9':['01506758180705145465'],
  '/':['0068'],
  G:['67581807011050616434'],
  L:['080060'],C:['6758180701105061'],
  M:['0008336860'],A:['003860','1353'],T:['0868','3830'],I:['3830'],
  R:['00085867655404','3460']
};
export function stamp(p,mat,text,step,height,r,point){
  for(const [i,ch] of [...text].entries()){
    if(ch===' ')continue;
    for(const path of strokes[ch]){
      let a;
      for(let j=0;j<path.length;j+=2){
        const x=step*(i-(text.length-1)/2+(Number(path[j])-3)/9),y=height*(Number(path[j+1])/8-.5);
        const b=point(x,y);
        if(a&&a.some((v,k)=>v!==b[k]))p.cyl(mat,a,b,r,r,6);
        a=b;
      }
    }
  }
}
