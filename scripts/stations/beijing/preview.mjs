// Isolated single-station entry. The shared Vite plugins, Cloudflare state and dependency cache stay untouched.
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { build,createServer } from "vite";
import react from "@vitejs/plugin-react";
const root=fileURLToPath(new URL("../../../",import.meta.url));
const config={
  root:resolve(root,"app/stations/beijing"),
  configFile:false, envFile:false, plugins:[react()],
  cacheDir:resolve(root,"dist/beijing/cache"), publicDir:resolve(root,"public"),
  server:{host:"127.0.0.1",port:5313,strictPort:true,fs:{allow:[root]}},
  build:{
    outDir:resolve(root,"dist/beijing/client"),emptyOutDir:true,copyPublicDir:false,
    // Keep both engine layers cacheable when the map or activities change.
    rolldownOptions:{output:{codeSplitting:{includeDependenciesRecursively:false,groups:[
      {name:"three-core",test:/\/three\/build\/three\.core\.js$/},
      {name:"three-webgl",test:/\/three\/build\/three\.module\.js$/}
    ]}}}
  }
};
if(process.argv.includes("--build")) {
  await build(config);
} else {
  const server=await createServer(config);
  await server.listen();
  server.printUrls();
  if(process.argv.includes("--open"))server.openBrowser();
}
