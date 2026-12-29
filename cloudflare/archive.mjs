// Keep AGR's existing append-only container and its shared browser/server validation.
import { validateArchiveRecord, toTimelineRow, validateTimelineRecord } from "../apps/agr/scripts/archive-contract.mjs";
const json = (status, body) => Response.json(body, {status, headers:{"Cache-Control":"no-store"}});
const maxBody = 256 * 1024;
const empty = () => ({schemaVersion:"0.1", readAt:new Date().toISOString(), count:0, refused:0, unreadable:0, records:[]});

export async function archive(request, target, send = (...args) => fetch(...args)) {
  if (!["GET", "POST"].includes(request.method)) return json(405,{errors:["Expected GET or POST"]});
  if (!target) return json(503,{errors:["Storage unavailable"]});
  let stage = "validation";
  try {
    const container = new URL(target);
    if (container.protocol !== "https:" || !container.hostname.endsWith(".blob.core.windows.net")) throw Error("Invalid target");
    stage = "request";
    const blob = (name, method = "GET", body, headers = {}, append = false) => {
      const address = container.origin + container.pathname.replace(/\/$/,"") + "/" + name + container.search + (append ? "&comp=appendblock" : "");
      return send(address, {method, body, redirect:"manual", headers:{"x-ms-version":"2023-11-03", ...headers}});
    };
    if (request.method === "GET") {
      const asked = Number(new URL(request.url).searchParams.get("limit"));
      const limit = Number.isInteger(asked) && asked>0 ? Math.min(asked,200) : 200;
      const feed = empty();
      const index = await blob("index.json");
      if (index.status === 404) return json(200,feed);
      if (!index.ok) {
        const issue = index.headers.get("x-ms-error-code") || "unspecified";
        stage = "read-" + index.status + "-" + (/^[A-Za-z]+$/.test(issue) ? issue : "failed");
        throw Error("Feed unavailable");
      }
      stage = "feed";
      const rows = new Map();
      for (const line of (await index.text()).split("\n")) {
        if (!line.trim()) continue;
        let row;
        try { row = JSON.parse(line); } catch { feed.unreadable++; continue; }
        if (validateTimelineRecord(row).length) { feed.refused++; continue; }
        rows.set(row.id,row);
      }
      feed.records = [...rows.values()].sort((a,b)=>String(b.finishedAt).localeCompare(String(a.finishedAt))).slice(0,limit);
      feed.count = feed.records.length;
      return json(200,feed);
    }
    if (Number(request.headers.get("Content-Length"))>maxBody) return json(413,{errors:["Body too large"]});
    const reader = request.body?.getReader();
    if (!reader) return json(400,{errors:["Missing body"]});
    const bytes = new Uint8Array(maxBody);
    let size = 0;
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      if (size+value.byteLength>maxBody) { await reader.cancel(); return json(413,{errors:["Body too large"]}); }
      bytes.set(value,size);
      size+=value.byteLength;
    }
    const body = bytes.subarray(0,size);
    let record;
    try { record=JSON.parse(new TextDecoder().decode(body)); } catch { return json(400,{errors:["body: not valid JSON"]}); }
    const errors = validateArchiveRecord(record);
    if (errors.length) return json(400,{errors});
    const id = String(record.id).replace(/[^A-Za-z0-9._-]/g,"-").slice(0,120);
    if (id.length<4 || id.startsWith(".")) return json(400,{errors:["Invalid record id"]});
    const row = toTimelineRow(record);
    if (validateTimelineRecord(row).length) return json(500,{errors:["Invalid timeline row"]});
    const name = "records/"+id+".json";
    const receipt = {id:record.id,storedAt:new Date().toISOString()};
    const created = await blob(name,"PUT",body,{"x-ms-blob-type":"BlockBlob","Content-Type":"application/json","If-None-Match":"*"});
    if (!created.ok) {
      if ([403,409,412].includes(created.status) && (await blob(name,"HEAD")).ok) return json(200,{...receipt,alreadyStored:true});
      throw Error("Record unavailable");
    }
    const add = () => blob("index.json","PUT",new TextEncoder().encode(JSON.stringify(row)+"\n"),{},true);
    let appended = await add();
    if (appended.status===404) {
      const ready=await blob("index.json","PUT",new Uint8Array(0),{"x-ms-blob-type":"AppendBlob","If-None-Match":"*"});
      if (!ready.ok && ![409,412].includes(ready.status)) throw Error("Index unavailable");
      appended=await add();
    }
    if (!appended.ok) throw Error("Cannot append");
    return json(201,receipt);
  } catch {
    // Never surface the signed container URL in logs or in the public response.
    return json(502,{errors:["The archive could not reach its storage"],stage});
  }
}
