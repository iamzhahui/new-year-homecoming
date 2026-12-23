// The isolated station preview provides its own local room service.
// Public integration must not expose an in-memory, non-durable room store.
export function POST(){
  return Response.json({error:"rooms_not_available"},{status:503,headers:{"Cache-Control":"no-store"}});
}
