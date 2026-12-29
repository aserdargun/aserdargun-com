import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
import { archive } from "./archive.mjs";

const call = (path, method = "GET") => worker.fetch(new Request("https://example.org"+path,{method}), {
  ASSETS: {fetch: async input=>new Response(new URL(input.url ?? input).pathname)}
});

test("localized SPA fallbacks only return the matching entry page", async () => {
  for(const app of ["ctx","hns","llm","lcl","sec","evl"]) {
    assert.equal(await (await call("/"+app+"/tr/lesson")).text(), "/"+app+"/");
    assert.equal(await (await call("/"+app+"/tr/missing.js")).text(), "/"+app+"/tr/missing.js");
  }
  assert.equal(await (await call("/missing")).text(),"/missing");
  assert.equal((await call("/ctx/?stage=memory")).headers.get("location"),"https://example.org/ctx/en/pipeline?stage=memory");
  assert.equal((await call("/en/")).status,301);
  assert.equal((await call("/ctx/","POST")).status,405);
});

const target = "https://example.blob.core.windows.net/sessions?sp=racl&sig=fixture%2Bonly";
const request = () => new Request("https://example.org/api/archive?limit=1");
test("the archive keeps the signed query intact and reports missing and invalid rows separately", async () => {
  const response = await archive(request(),target, async url=>{
    assert.equal(url,target.replace("/sessions?", "/sessions/index.json?"));
    return new Response("not-json\n{}\n");
  });
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.refused,1);
  assert.equal(data.unreadable,1);
  assert.equal(data.count,0);
  assert.equal((await archive(request(),target,async()=>new Response("",{status:404}))).status,200);
  assert.equal((await archive(request(),undefined)).status,503);
  const failed=await archive(request(),target,async()=>new Response("",{status:403}));
  assert.equal(failed.status,502);
  assert.ok(!(await failed.text()).includes("sig="));
});
test("invalid submissions never write to storage", async () => {
  for(const [body,status] of [["{}",400],["bad",400],["x".repeat(262145),413]]){
    let calls=0;
    const req = new Request(request(),{method:"POST",body});
    assert.equal((await archive(req,target,()=>{calls++;})).status,status);
    assert.equal(calls,0);
  }
});
