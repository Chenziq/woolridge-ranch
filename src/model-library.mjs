import * as T from './vendor/three.module.js';

// The art/export.py profile uses one indexed primitive per rigid joint, with
// contact shading in COLOR_0. No texture, decoder or remote library is needed.
const parts=new Map(),felt=new T.MeshStandardMaterial({vertexColors:true,roughness:.88});
const arrays={5121:Uint8Array,5123:Uint16Array,5126:Float32Array};
export function decodeModel(data){
  const view=new DataView(data);
  if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==data.byteLength)throw Error('Invalid GLB');
  const bytes=view.getUint32(12,true);
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,bytes)));
  const read=i=>{
    const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView];
    const C=arrays[a.componentType],size={SCALAR:1,VEC3:3,VEC4:4}[a.type];
    return new T.BufferAttribute(new C(data,28+bytes+(v.byteOffset||0)+(a.byteOffset||0),size*a.count),size,!!a.normalized);
  };
  const entries=new Map();
  for(const {name,translation,mesh} of gltf.nodes){
    const {attributes:a,indices}=gltf.meshes[mesh].primitives[0];
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',read(a.POSITION));
    geometry.setAttribute('normal',read(a.NORMAL));
    geometry.setAttribute('color',read(a.COLOR_0));
    geometry.setIndex(read(indices));
    geometry.computeBoundingSphere();
    entries.set(name,{geometry,pivot:new T.Vector3(...translation),zones:a._COAT==null?null:read(a._COAT)});
  }
  return entries;
}
const sources=['sheep','shepherd','dog','props','valley'];
export async function loadModels(){
  await Promise.all(sources.map(async stem=>{
    const abort=new AbortController();
    const timeout=setTimeout(()=>abort.abort(),18000);
    try{
      const response=await fetch(new URL('./models/'+stem+'.glb?v=0.7.0',import.meta.url),{signal:abort.signal});
      if(!response.ok)throw Error(String(response.status));
      const entries=decodeModel(await response.arrayBuffer());
      for(const [name,part] of entries)parts.set(name,part);
    }catch(error){
      // A failed or stale asset should never make a save unplayable.
      console.warn('模型暂不可用，启用内置造型',stem,error);
    }finally{clearTimeout(timeout);}
  }));
}
export const hasModel=name=>parts.has(name);
// The gallery offsets live on root pivots only. Child hinges stay relative.
export function landmark(parent,name,x,y,z){
  if(!parts.has('valley_'+name))return null;
  const obj=rig('valley')(name,parent);
  obj.position.set(x,y,z);
  return obj;
}
export function poultryRig(parent,kind,shade){
  const prefix='valley_'+kind;
  if(!parts.has(prefix+'_body'))return null;
  const bird=new T.Group(),joint=rig(prefix,shade?({chicken:3,duck:1,goose:2})[kind]:0);
  parent.add(bird);
  const body=joint('body',bird);
  body.position.set(0,0,0);
  const head=joint('head',body);
  const feet=['footL','footR'].map(id=>joint(id,body));
  const wings=['left','right'].map(id=>joint(id,body));
  const jaw=kind==='goose'?joint('jaw',head):null;
  return {bird,head,feet,wings,jaw,positioned:false};
}
export function prop(parent,name,x,y,z,scale=1,angle=0){
  const entry=parts.get('prop_'+name);
  if(!entry)return false;
  const obj=new T.Mesh(entry.geometry,felt);
  obj.name='prop_'+name;
  obj.position.set(x,y,z);
  obj.scale.setScalar(scale);obj.rotation.y=angle;
  obj.castShadow=obj.receiveShadow=true;
  parent.add(obj);
  return true;
}
function tinted(entry,coat){
  if(!coat||!entry.zones)return entry.geometry;
  const variants=entry.variants??=[];
  if(variants[coat])return variants[coat];
  const base=entry.geometry,geo=new T.BufferGeometry();
  geo.setIndex(base.index);
  for(const key of ['normal','position'])geo.setAttribute(key,base.attributes[key]);
  const colors=base.attributes.color.clone();
  const wool=[0,'#ffbe9a','#aaa8ad','#ffe2a7'][coat];
  const face=[0,'#9c5c4a','#554647','#9b6947'][coat];
  const ratio=(a,b)=>{
    const target=new T.Color(a),source=new T.Color(b);
    return target.setRGB(target.r/source.r,target.g/source.g,target.b/source.b);
  };
  const tint=[null,ratio(wool,'#fff4dc'),ratio(face,'#98674e')];
  for(let i=0;i<colors.count;i++){
    const t=tint[entry.zones.getX(i)];
    if(t)colors.setXYZ(i,Math.min(1,colors.getX(i)*t.r),Math.min(1,colors.getY(i)*t.g),Math.min(1,colors.getZ(i)*t.b));
  }
  geo.setAttribute('color',colors);
  variants[coat]=geo;
  return geo;
}
// Positions in Blender are global rest coordinates. Store rest pivots separately
// so animation updates cannot accumulate errors between parent and child.
export function rig(prefix,coat=0){
  const origin=new T.Vector3();
  return (name,parent)=>{
    const id=prefix+'_'+name,entry=parts.get(id);
    const joint=new T.Mesh(tinted(entry,coat),felt);
    joint.name=id;
    joint.castShadow=joint.receiveShadow=true;
    joint.userData.pivot=entry.pivot;
    joint.position.subVectors(entry.pivot,parent.userData.pivot??origin);
    parent.add(joint);
    return joint;
  };
}
