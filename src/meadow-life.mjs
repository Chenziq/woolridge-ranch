import * as T from './vendor/three.module.js';

// Sparse, repeatable world-space points, independent of the simulation clock.
export function meadowLife(scene,height,ground){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const dummy=new T.Object3D(),tint=new T.Color();
  const leafGeo=new T.SphereGeometry(1,6,4);
  const batch=(mat,n)=>{
    const mesh=new T.InstancedMesh(leafGeo,mat,n);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  };
  const wings=batch(new T.MeshStandardMaterial({roughness:.82}),72);
  const drift=batch(new T.MeshStandardMaterial({roughness:.95}),84);
  const lights=batch(new T.MeshBasicMaterial({color:0xffee83,toneMapped:false}),72);
  const seed=(i,step)=>Math.sin(i*23.324+step*55.221)*45321.97%1;
  const spots=[];
  for(let i=0;i<1900;i++){
    const x=seed(i,1)*68-4,z=seed(i,2)*54+18;
    if(!ground(x,z))continue;
    spots.push({x,y:height(x,z),z,offset:seed(i,3)*7});
  }
  spots.unshift(...[[8,3],[18,8],[4,-4],[17,14],[-12,5],[-23,1]].map(([x,z],i)=>({x,z,y:height(x,z),offset:i*3.26})));
  const colors=['#5abdef','#ffc741','#fff7bd','#eb9473'];
  return (game,time,sky,dark,focus,close)=>{
    const calm=(sky==='sun'||sky==='cloud')&&game.season!==3&&!reduce.matches;
    wings.visible=calm&&dark<.26&&game.season<2;
    lights.visible=calm&&dark>.46&&game.season<2;
    drift.visible=calm&&dark<.46&&game.season!==1;
    if(!calm)return;
    let w=0,d=0,l=0;
    for(let i=0;i<spots.length;i++){
      const {x,y,z,offset}=spots[i];
      if(Math.abs(focus.x-x)>22||Math.abs(focus.z-z)>22)continue;
      const t=time+offset;
      if(lights.visible&&l<72){
        const intensity=.5+.5*Math.sin(t*2.2+Math.sin(offset));
        dummy.position.set(x+.44*Math.sin(t),y+.39+intensity*.36,z+.62*Math.cos(t*.5));
        dummy.scale.setScalar((.018+.047*intensity)*dark);
        dummy.updateMatrix();lights.setMatrixAt(l++,dummy.matrix);
      }
      if(wings.visible&&(i<6||i%14===0)&&w<72){
        const dx=x+.91*Math.sin(t*.82),dz=z+1.22*Math.cos(t*.57);
        if(close&&Math.hypot(dx-focus.x,dz-focus.z)<1.9)continue;
        for(const side of [-1,1])for(const front of [0,1]){
          const fold=.82+Math.sin(t*18)*.74;
          const size=front?.118:.087;
          dummy.position.set(dx+side*size*Math.cos(fold),y+.79+.29*Math.sin(t*1.8)+size*Math.sin(fold),dz+front*.117);
          dummy.scale.set(size,.024,size*.87);
          dummy.rotation.set(.18,side*(front?-.33:.33),side*fold);
          dummy.updateMatrix();wings.setMatrixAt(w,dummy.matrix);
          wings.setColorAt(w++,tint.set(colors[i%4]).multiplyScalar(front?1.32:.77));
        }
      }
      if(drift.visible&&i%2===0&&d<84){
        const phase=(t*.145+20)%1;
        const size=(game.season===0?.068:.094)*Math.min(phase*8,1,(1-phase)*8);
        dummy.position.set(x+phase*3+.39*Math.sin(t*2.1),y+5*(1-phase),z+.67*Math.cos(t*1.2));
        dummy.rotation.set(t+offset,t*1.45,t*.57);
        dummy.scale.set(size,.19*size,.64*size);
        dummy.updateMatrix();drift.setMatrixAt(d,dummy.matrix);
        drift.setColorAt(d++,tint.set(game.season===0?(i%4?'#ffafbe':'#fff6ef'):(i%4?'#efa936':'#d95b31')));
      }
    }
    wings.count=w;drift.count=d;lights.count=l;
    for(const mesh of [wings,drift,lights])if(mesh.visible&&mesh.count){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  };
}
