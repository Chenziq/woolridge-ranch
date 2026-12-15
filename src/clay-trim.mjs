import * as T from './vendor/three.module.js';
import {matte,organic} from './clay-parts.mjs';

// All clay on one bone can share one draw call. Keep movable joints, particle
// effects, metallic fastenings and the instanced fleece outside the batch.
const batches=new Map();
const felt=matte('#ffffff',{vertexColors:true});
export function bakeClay(parent,key){
  const bits=parent.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&m.visible&&!m.material.metalness);
  if(bits.length<2)return;
  let geometry=batches.get(key);
  if(!geometry){
    let count=0;
    for(const m of bits)count+=m.geometry.attributes.position.count;
    const xyz=new Float32Array(count*3),normals=new Float32Array(count*3),colors=new Float32Array(count*3);
    const indices=[],v=new T.Vector3(),normalMatrix=new T.Matrix3(),tone=new T.Color();
    let offset=0;
    for(const m of bits){
      m.updateMatrix();
      normalMatrix.getNormalMatrix(m.matrix);
      const {position,normal}=m.geometry.attributes;
      tone.copy(m.material.emissive).multiplyScalar(m.material.emissiveIntensity).add(m.material.color);
      for(let i=0;i<position.count;i++){
        const j=(offset+i)*3;
        v.fromBufferAttribute(position,i).applyMatrix4(m.matrix).toArray(xyz,j);
        v.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(normals,j);
        tone.toArray(colors,j);
      }
      const index=m.geometry.index;
      for(let i=0;i<(index?.count??position.count);i++)indices.push(offset+(index?index.getX(i):i));
      offset+=position.count;
    }
    geometry=new T.BufferGeometry();
    for(const [name,data] of Object.entries({position:xyz,normal:normals,color:colors})){
      geometry.setAttribute(name,new T.BufferAttribute(data,3));
    }
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    batches.set(key,geometry);
  }
  const mesh=new T.Mesh(geometry,felt);
  mesh.receiveShadow=true;
  mesh.castShadow=bits.some(m=>m.castShadow);
  parent.remove(...bits);
  parent.add(mesh);
}

export function seam(parent,material,points,radius){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const geometry=new T.TubeGeometry(curve,points.length*3,radius,6,false);
  return organic(parent,material,0,0,0,1,1,1,{geometry,shadow:false});
}
