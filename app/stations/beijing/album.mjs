// Keep full resolution shots in a separate store from the small progress document.
function album(mode,fn) {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open("nian.beijing.shichahai.photos",1);
    open.onupgradeneeded=()=>open.result.createObjectStore("album");
    open.onerror=()=>reject(open.error);
    open.onblocked=()=>reject(new Error("Album busy"));
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction("album",mode);
      const request=fn(tx.objectStore("album"));
      tx.oncomplete=()=>{db.close();resolve(request.result);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  });
}
export const savePhoto=(key,image)=>album("readwrite",store=>store.put(image,key));
export async function getPhoto(key) {
  const image=await album("readonly",store=>store.get(key));
  return typeof image==="string" && image.startsWith("data:image/jpeg;base64,")?image:null;
}
export function downloadPhoto(image) {
  const a=document.createElement("a");
  a.download="北京什刹海-年景.jpg";a.href=image;a.click();
}
