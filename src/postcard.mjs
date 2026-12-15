// Capture from the game renderer directly. Nothing is uploaded or stored in the save.
export function makePostcard(view,{season,day,time,weather}){
  const card=document.createElement('canvas');
  const scale=Math.min(1,2220/Math.max(view.width,view.height));
  const w=Math.round(view.width*scale),h=Math.round(view.height*scale);
  const unit=Math.min(w,h*1.65)/840;
  const pad=Math.round(25*unit),credit=Math.round(126*unit);
  card.width=w+2*pad;
  card.height=h+pad+credit;
  const ctx=card.getContext('2d');
  ctx.fillStyle='#fff9e8';
  ctx.fillRect(0,0,card.width,card.height);
  const sky=getComputedStyle(view.parentElement);
  const gradient=ctx.createLinearGradient(0,pad,0,h+pad);
  gradient.addColorStop(0,sky.getPropertyValue('--sky-top').trim());
  gradient.addColorStop(1,sky.getPropertyValue('--sky').trim());
  ctx.fillStyle=gradient;
  ctx.fillRect(pad,pad,w,h);
  ctx.drawImage(view,pad,pad,w,h);
  ctx.translate(pad,pad+h);
  ctx.scale(unit,unit);
  ctx.fillStyle='#2e573e';
  ctx.font='bold 46px "Songti SC","Noto Serif CJK SC",serif';
  ctx.fillText('溪谷牧场',4,66);
  ctx.font='bold 15px Georgia,serif';
  ctx.fillText('W  O  O  L  R  I  D  G  E      R  A  N  C  H',6,98);
  ctx.textAlign='right';
  ctx.font='bold 29px "PingFang SC",sans-serif';
  ctx.fillText(season+'季    第 '+day+' 天',w/unit-130,57);
  ctx.fillStyle='#755638';
  ctx.font='24px "PingFang SC",sans-serif';
  ctx.fillText(weather+'    '+time,w/unit-130,94);
  ctx.translate(w/unit-58,63);
  ctx.rotate(-.19);
  ctx.strokeStyle=ctx.fillStyle='#b3553c';
  ctx.lineWidth=3;
  for(const r of [49,43]){
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  }
  ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(-22,-8);ctx.bezierCurveTo(-23,-17,-10,-20,-9,-15);
  ctx.bezierCurveTo(-5,-28,10,-25,12,-16);
  ctx.bezierCurveTo(30,-16,28,4,15,4);
  ctx.lineTo(-15,4);ctx.bezierCurveTo(-28,6,-32,-7,-22,-8);
  ctx.moveTo(-10,4);ctx.lineTo(-10,9);ctx.moveTo(8,4);ctx.lineTo(8,9);ctx.stroke();
  ctx.beginPath();ctx.ellipse(17,-6,9,8,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff9e8';ctx.beginPath();ctx.arc(19,-8,1.7,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#b3553c';ctx.textAlign='center';ctx.font='bold 15px "Songti SC",serif';
  ctx.fillText('牧场好手',0,26);
  return card.toDataURL('image/png');
}
