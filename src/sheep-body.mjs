export function sheepScale(sheep){
  const ageScale=sheep.age<3?.55:sheep.age<7?.77:1;
  return ageScale*(.965+(sheep.id%4)*.025);
}

export function sheepFootprint(sheep){
  const size=sheepScale(sheep);
  const width=(.91+.09*Math.min(100,Math.max(0,sheep.wool||0))/100)*size;
  return {sheep,width,length:1.40*size,forwardX:Math.sin(sheep.heading),forwardZ:Math.cos(sheep.heading)};
}

export function sheepBodyReach(body,x,z){
  const forward=x*body.forwardX+z*body.forwardZ;
  return Math.sqrt(body.width**2+(body.length**2-body.width**2)*forward**2);
}
