import * as T from "three";
import { bridge, distance, rad, PI } from "./plan.mjs";
import { sculpt } from "./people.mjs";

const centre=-71*rad, sx=Math.sin(centre), cz=Math.cos(centre);
const formation=[[0,0,0],[1.9,-.22,-1.8],[-1.73,.53,-.86],[3.23,.42,1.36],[.53,-.58,1.73],
  [-3.68,.08,1.31],[-2.57,-.63,-1.66],[-4.97,.39,2.97],[-5.64,-.06,-1.08]];

// Local +z is the bird's beak. Each wing has its own hinge and feathers.
export function flight(scene,mat,cue) {
  function batch(draw) {
    const part=new T.InstancedMesh(sculpt(mat,draw).geometry,mat,formation.length);
    part.frustumCulled=false;scene.add(part);return part;
  }
  const bodies=batch(a=>{
    a("ball",0xeee6cf,0,0,0,.111,.119,.244);
    a("ball",0x394655,0,.034,-.043,.113,.096,.213);
    a("ball",0x31595b,0,.081,.129,.094,.128,.094,0,.31);
    a("ball",0x292e39,0,.173,.181,.083,.088,.086);
    a("bud",0xe5a25d,0,.161,.27,.034,.021,.073);
    for(const s of [-1,1])a("bud",0xffce87,s*.076,.185,.203,.015);
    a("box",0x4d5264,0,.016,-.252,.235,.029,.24,0,-.116);
    a("box",0x242b38,0,.003,-.361,.24,.026,.057);
  });
  const wings=[-1,1].map(s=>batch(a=>{
    a("ball",0xc8cdd0,s*.191,0,0,.263,.049,.153,0,0,-.073*s);
    for(let i=0;i<6;i++)
      a("bud",i>3?0x2e3644:0x586171,s*(.282+i*.047),-.019,-.119+i*.038,
        .183,.024,.041,0,0,s*(.95-i*.101));
    a("box",0x262e39,s*.246,.037,-.039,.049,.016,.21,0,0,-.334*s);
  }));
  const all=[bodies,...wings],bird=new T.Object3D(),joint=new T.Object3D(),projected=new T.Vector3();
  bird.add(joint);
  let watch=false,last=-18,show=false,started=false;
  function wait(t) {
    watch=true;last=t;started=false;
    cue("whistle",0,-.71,.8);
  }
  function reset() {watch=false;started=false;}
  function update(cam,pos,time,still,lens,listening=false) {
    const near=distance(pos,bridge)<37;
    if(watch && !lens)reset();
    const elapsed=watch?time-last:(time+11)%38;
    if(elapsed>9 && watch)reset();
    // Reduced motion offers the same photograph, held in place until the shutter is pressed.
    const visible=near && (watch || listening || (!still && !lens && elapsed<9));
    show=false;
    all.forEach(m=>{m.visible=visible;});
    if(!visible)return;
    const u=still?.5:listening?.5+.23*Math.sin(time*.44):Math.min(1,elapsed/9);
    if(watch && u>=.27 && !started) {
      started=true;cue("whistle",0,-.26,.82);cue("whistle",.84,.31,.67);
    }
    const phase=u*PI*2;
    let inFrame=0;
    if(lens)cam.updateMatrixWorld();
    for(const [i,[dx,dy,dz]] of formation.entries()){
      // Enter from outside even a landscape phone. The flock glides through the centre slowly.
      const along=(u-.5)*39+(u-.5)**3*128+dx+1.21, depth=20.7+dz+2.6*Math.cos(phase+i*.04);
      const h=7.74+dy+Math.sin(phase+i*.26)*.47;
      bird.position.set(bridge[0]+along*cz+depth*sx,h,bridge[1]+along*sx-depth*cz);
      bird.rotation.set(.019,PI/2-centre+.29*Math.sin(phase),.164*Math.sin(phase+.46),"YXZ");
      bird.scale.setScalar(1.08-(i%3)*.086);
      bird.updateMatrixWorld(true);
      bodies.setMatrixAt(i,bird.matrixWorld);
      for(let side=0;side<2;side++){
        const s=side===0?-1:1;
        joint.position.set(s*.058,.049,.022);
        joint.rotation.z=s*(.085+.706*Math.sin(time*14.8+i*1.7));
        joint.updateMatrixWorld(true);
        wings[side].setMatrixAt(i,joint.matrixWorld);
      }
      if(lens) {
        projected.copy(bird.position).project(cam);
        if(Math.abs(projected.x)<.81 && projected.y<.69 && projected.y>-.58 && Math.abs(projected.z)<1)inFrame++;
      }
    }
    all.forEach(m=>{m.instanceMatrix.needsUpdate=true;});
    show=inFrame>=3;
  }
  return {wait,update,reset,caught:()=>show,watching:()=>watch};
}
