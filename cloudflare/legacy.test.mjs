import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { legacyApplicationCodes } from "../tools/application-links.mjs";
const builder = new URL("../tools/legacy-redirect.mjs",import.meta.url);
test("legacy pages preserve the requested path, query and fragment for exactly 36 applications", () => {
  const codes=legacyApplicationCodes;
  assert.equal(codes.length,36);
  const dir=mkdtempSync(join(tmpdir(),"legacy-pages-"));
  const build=code=>execFileSync(process.execPath,[builder.pathname,code,dir],{stdio:"pipe"});
  try {
    for (const code of codes) {
      build(code);
      assert.deepEqual(readdirSync(dir).sort(),["index.html","staticwebapp.config.json"]);
      const page=readFileSync(join(dir,"index.html"),"utf8");
      const config=JSON.parse(readFileSync(join(dir,"staticwebapp.config.json")));
      const source=page.match(/<script>([\s\S]+?)<\/script>/)[1];
      const hash=createHash("sha256").update(source).digest("base64");
      assert.ok(config.globalHeaders["Content-Security-Policy"].includes("'sha256-"+hash+"'"));
      assert.equal(config.navigationFallback.rewrite,"/index.html");
      for (const pathname of ["/","/index.html","/tr/pipeline","//example.net","/gex/sm"]) {
        let result;
        const location={pathname,search:"?lang=tr&q=x%20y",hash:"#help",replace:v=>{result=v;}};
        runInNewContext(source,{location,URL});
        const path=pathname==="/index.html"?"/":pathname;
        const prefix=code==="gex" && path.startsWith("/gex/")?"":"/"+code;
        assert.equal(result,"https://aserdargun.com"+prefix+path+location.search+location.hash);
      }
    }
    for(const code of ["inf","nxt","stk","ctm","jpa","bld","prh","rsi","dgm","dlm","tsf","aud","lha","rlv","vla","www","../"]) assert.throws(()=>build(code));
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
