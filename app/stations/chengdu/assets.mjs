const root="/places/chengdu/";
const reader=()=>import("three/examples/jsm/loaders/GLTFLoader.js");

export function ensureLive(signal){
  if(signal.aborted)throw signal.reason||new DOMException("Cancelled","AbortError");
}

// An upstream server may have transparently decoded the model. On older
// WebViews only, load Three's bundled gzip decoder on demand.
export async function modelBytes(blob,Stream=globalThis.DecompressionStream){
  const head=new Uint8Array(await blob.slice(0,2).arrayBuffer());
  if(head[0]!==31||head[1]!==139)return blob.arrayBuffer();
  if(Stream&&blob.stream){
    return new Response(blob.stream().pipeThrough(new Stream("gzip"))).arrayBuffer();
  }
  const {gunzipSync}=await import("three/examples/jsm/libs/fflate.module.js");
  const bytes=gunzipSync(new Uint8Array(await blob.arrayBuffer()));
  return bytes.byteLength===bytes.buffer.byteLength?bytes.buffer:bytes.slice().buffer;
}

// A dropped connection may happen before the server has returned any HTTP
// response. Retry only this transient case. Status failures keep the explicit
// retry / stay-in-district affordance in the interface.
async function localAsset(name,signal){
  try{return await fetch(root+name+"?v=chengdu-fac39bc",{signal});}
  catch(error){
    if(signal.aborted||!(error instanceof TypeError))throw error;
    await new Promise(resolve=>setTimeout(resolve,159));
    ensureLive(signal);
    return fetch(root+name+"?v=chengdu-fac39bc",{signal,cache:"reload"});
  }
}
async function loadDistricts(signal) {
  const response=await localAsset("walk.json",signal);
  if(!response.ok)throw new Error("Chengdu map unavailable ("+response.status+")");
  return (await response.json()).zones;
}

async function compressedModel(name,signal){
  const response=await localAsset(name,signal);
  if(!response.ok)throw new Error("Chengdu model unavailable ("+response.status+")");
  return {name,file:await response.blob()};
}

// Start the map and both initial transfers in the same turn as the dynamic
// imports. Keep the files compressed until their scene is ready to parse.
export async function arrivalAssets(signal){
  const [zones,players,street]=await Promise.all([
    loadDistricts(signal),compressedModel("players.bin",signal),compressedModel("main.bin",signal),reader(),
  ]);
  ensureLive(signal);
  return {zones,players,street};
}

export async function loadSculpture(name,signal,cached) {
  const {file}=cached?.name===name?cached:await compressedModel(name,signal);
  ensureLive(signal);
  const [bytes,{GLTFLoader}]=await Promise.all([
    modelBytes(file),reader(),
  ]);
  ensureLive(signal);
  const {scene}=await new GLTFLoader().parseAsync(bytes,root);
  if(signal.aborted)release(scene);
  ensureLive(signal);
  return scene;
}

export function release(root,retain=false) {
  const geometry=new Set(),materials=new Set(),textures=new Set();
  root.traverse(o=>{
    if(o.geometry)geometry.add(o.geometry);
    if(o.isInstancedMesh)o.dispose();
    if(o.isSkinnedMesh)o.skeleton.dispose();
    for(const m of [o.material].flat())if(m)materials.add(m);
  });
  for(const m of materials){
    for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
    m.dispose();
  }
  textures.forEach(t=>t.dispose());
  geometry.forEach(g=>g.dispose());
  if(!retain)root.clear();
}
