export const pastureGridSize=9;
const edge=pastureGridSize-1;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

export function pastureDistance(field,x,z){
  return Math.hypot((x-field.x)/field.rx,(z-field.z)/field.rz);
}
function sampleCells(field,x,z,visit){
  const u=clamp(((x-field.x)/field.rx+1)*edge/2,0,edge);
  const v=clamp(((z-field.z)/field.rz+1)*edge/2,0,edge);
  const col=Math.floor(u),row=Math.floor(v),dx=u-col,dz=v-row;
  const offset=row*pastureGridSize+col;
  visit(offset,(1-dx)*(1-dz));
  if(col<edge)visit(offset+1,dx*(1-dz));
  if(row<edge)visit(offset+pastureGridSize,(1-dx)*dz);
  if(col<edge&&row<edge)visit(offset+pastureGridSize+1,dx*dz);
}
export function markGrazing(cells,field,x,z,eaten){
  sampleCells(field,x,z,(i,weight)=>{
    cells[i]=Math.min(1,(cells[i]??0)+eaten*weight*.36);
  });
}
export function pastureCoverage(field,x,z,amount,cells){
  if(amount<=.1)return 0;
  let wear=0;
  if(cells)sampleCells(field,x,z,(i,weight)=>{wear+=(cells[i]??0)*weight;});
  return clamp(amount/78,0,1)*(1-.975*wear);
}
export function recoverGrazing(cells,grassRegrown){
  if(grassRegrown<=0)return;
  const remaining=Math.max(0,1-grassRegrown/55);
  for(let i=0;i<cells.length;i++)cells[i]=(cells[i]??0)*remaining;
}
