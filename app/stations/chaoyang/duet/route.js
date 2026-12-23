// Online room migration and cross-device acceptance are pending. Local preview provides its own room service.
export function POST(){
  return Response.json({error:"rooms_not_available"},{status:503,headers:{"Cache-Control":"no-store"}});
}
