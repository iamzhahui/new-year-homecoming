import * as T from 'three';

// A small, world-space display for outdoor scenes without an existing show.
// One draw call, anchored at launch, with the city's own audio bus.
export function nightShells(scene,fire) {
  const count=68, tail=4, xyz=new T.BufferAttribute(new Float32Array(count*tail*3),3);
  const tint=new T.BufferAttribute(new Float32Array(count*tail*3),3);
  const geometry=new T.BufferGeometry().setAttribute('position',xyz).setAttribute('color',tint);
  const stars=new T.Points(geometry,new T.PointsMaterial({
    size:.27,vertexColors:true,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending
  }));
  scene.add(stars);
  stars.visible=false;
  const rays=Array.from({length:count},(_,i)=>{
    const y=2*(i+.5)/count-1, r=Math.sqrt(1-y*y), a=i*2.39996;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  });
  const gold=new T.Color(0xffcc68), colours=[0xff6450,0x87ddff,0xff9fce].map(c=>new T.Color(c));
  let start=null, sequence=0, popped=false;
  return (cam,time,night,active)=>{
    if(!active||time<=0||night<.65){stars.visible=false;start=null;return;}
    if(start===null||time<start){
      start=time;popped=false;
      cam.updateWorldMatrix(true,false);
      const angle=Math.atan2(cam.matrixWorld.elements[8],cam.matrixWorld.elements[10])+(sequence%3-1)*.22;
      const distance=Math.min(50, cam.far*.68);
      stars.position.setFromMatrixPosition(cam.matrixWorld);
      stars.position.x-=distance*Math.sin(angle);
      stars.position.z-=distance*Math.cos(angle);
      stars.position.y+=distance*.41;
      stars.scale.setScalar(distance/50);
    }
    const age=time-start-.9;
    if(age>2.35){
      stars.visible=false;
      if(age>4.8){start=null;sequence++;}
      return;
    }
    stars.visible=true;
    if(age>=0&&!popped){popped=true;if(age<.35)fire?.();}
    let n=0;
    for(let i=0;i<(age<0?1:count);i++){
      const [x,y,z]=rays[i],colour=i%4?colours[sequence%3]:gold;
      for(let j=0;j<tail;j++){
        const t=age-j*.044,r=age<0?0:(1-Math.exp(-2.6*Math.max(0,t)))*(i%4?7:4);
        const f=(1-j/tail)*Math.min(1,(2.35-age)*.77);
        xyz.setXYZ(n,x*r,age<0?13*t-6*t*t:y*r-1.55*t*t,z*r);
        tint.setXYZ(n++,colour.r*f,colour.g*f,colour.b*f);
      }
    }
    geometry.setDrawRange(0,n);
    xyz.needsUpdate=tint.needsUpdate=true;
    stars.frustumCulled=false;
  };
}
