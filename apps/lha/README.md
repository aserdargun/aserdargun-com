# LHA — Uzun Süreli Ajan Görevleri Laboratuvarı / Long-Horizon Agents Lab

[Türkçe](https://aserdargun.com/lha/?lang=tr) · [English](https://aserdargun.com/lha/?lang=en)

Dün doğru olan bilgi, bugün hâlâ kullanılabilir mi? Aynı sentetik santral olayını üç vardiyada incele.
İlk vardiyada M17 gözlemi ve F17 işi devredilir. İkinci vardiyada B24 sensör değişimi,
oturum kesintisi ve prosedür güncellemesi gelir. Üçüncü vardiyada eski not tekrar bulunur.
Ajanın hangi kayıtları güncel sayacağına ve tek ölçümle ne yapacağına karar ver.
Denemeni iki örnek yaklaşımla karşılaştır. Her birinin olay kaydını adım adım inceleyebilirsin.

Can we still rely on what was true yesterday? Six decisions carry one fictional incident across
three shifts. The checkpoint identifies completed work. A handover preserves unfinished work.
Finding a historic record does not make its calibration current. Compare your decisions with
direct reuse and revalidation on the same events. Replay any of the three logs.

## Model and boundaries

- The simulation is deterministic and local. It uses no external model, plant data, equipment interface or messaging service.
  All values, dates, identifiers and procedure versions are fictional teaching inputs.
- The first reading belongs to VS-17 / C04. VS-24 / C09 has only one reading. P-8 v3 requires two in this exercise.
  The cause remains unresolved on every path. A review or a follow-up request is only a log entry.
- Each repeated B24 entry counts as duplicate work. Missing F17 at the last handover counts as lost work.
  A successful resume requires the original task and a checkpoint that avoids repeating B24.
  Applying an old calibration and applying a superseded procedure count separately.
- The browser saves the decision sequence, current selection and pause state under `lha:unit2:v1` in localStorage.
  The selected comparison log and event also survive closing the tab. Playback resumes only when requested.
  A new run replaces the saved decisions and replay position. If storage is unavailable, the session lasts until reload.
  TR/EN switches preserve the current run and replay without a reload.
- HNS, ARL, MEM, DPL and EVL are independent learning links. No state is sent to them.

## Development

Use the pinned Node version in .nvmrc and run the following commands in apps/lha.

```sh
npm ci
npm run dev
# http://127.0.0.1:8057/lha/?lang=en
npx playwright install chromium
npm run validate
```

The build outputs dist/ with a fixed /lha/ base. The monorepo inserts shared navigation and
icons when it stages this export. To verify a composed or deployed copy with the same tests, run
`LAB_BASE_URL=https://aserdargun.com/lha/ npm run test:e2e`. The public deployment uses the portal workflow.
