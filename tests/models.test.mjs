import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeModel,loadModels,rig,prop} from '../src/model-library.mjs';
import {createSheep,poseSheep} from '../src/sheep-model.mjs';
import {createShepherd,poseShepherd,createSheepdog,poseSheepdog} from '../src/ranch-characters.mjs';
import {Group} from '../src/vendor/three.module.js';
import {newGame} from '../src/game.mjs';

test('Blender 关节数据完整，顶点和三角面可用，模型文件大小受控',async()=>{
  let total=0;
  for(const [name,count] of Object.entries({sheep:20,shepherd:13,dog:23,props:5})){
    const file=await readFile(new URL('../src/models/'+name+'.glb',import.meta.url));
    total+=file.length;
    const parts=decodeModel(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
    assert.equal(parts.size,count);
    for(const [key,{geometry:g,pivot}] of parts){
      assert(pivot.toArray().every(Number.isFinite),key);
      assert(g.boundingSphere.radius>0&&Number.isFinite(g.boundingSphere.radius),key);
      assert.equal(g.index.count%3,0);
      assert.equal(g.attributes.color.count,g.attributes.position.count);
      assert.equal(g.attributes.normal.count,g.attributes.position.count);
      assert(g.index.array.every(i=>i<g.attributes.position.count),key);
    }
  }
  assert(total<3*1024*1024);
});

test('Blender 模型装配到游戏骨架，四种毛色、摸摸、吃草、口哨与警戒不会破坏变换',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(await readFile(url)));
  await loadModels();
  const game=newGame(),group=new Group();
  for(const name of ['planter','market','haycart','dairy','trough'])assert(prop(group,name,0,0,0));
  const models=game.sheep.map(createSheep);
  assert.equal(models[0].scarf.bell.name,'sheep_bell');
  assert.notDeepEqual(models[0].fleece.geometry.attributes.color.array,models[1].fleece.geometry.attributes.color.array);
  assert.equal(models[1].fleece.geometry,rig('sheep',1)('fleece',new Group()).geometry);
  const dog=createSheepdog(),person=createShepherd();
  assert.equal(dog.head.name,'dog_head');
  assert.equal(person.body.name,'shepherd_body');
  group.add(dog.g,person.g,...models.map(m=>m.g));
  for(let i=0;i<120;i++){
    const time=i/60;
    if(i===3)game.sheep[0].petted=1;
    game.sheep[1].grazing=true;game.sheep[2].drinking=true;
    models.forEach((model,j)=>poseSheep(model,game.sheep[j],time,1/60,0,.3));
    poseSheepdog(dog,game.pup,time,1/60,0,{guard:i>60,wind:.42});
    poseShepherd(person,game.player,time,1/60,0,{whistleAge:time,wind:.42});
    group.updateMatrixWorld(true);
    group.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),o.name));
    if(i===10)assert(models[0].affection.visible);
  }
  assert(!models[0].affection.visible);
});
