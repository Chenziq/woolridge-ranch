import * as T from './vendor/three.module.js';

const solid=new T.SphereGeometry(1,18,13);
export const matte=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.92,...extra});
export function organic(parent,material,x,y,z,sx,sy,sz,{geometry=solid,shadow=true}={}){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);
  mesh.castShadow=shadow;mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
