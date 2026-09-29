# DTR working contract

- Build the bilingual digital-triplet laboratory: a fictional P-101 pumping circuit with a separate sensor and data path, an independent digital twin, three alternatives, explainable constraints, human approval, prediction-versus-outcome comparison, and a versioned JSON experiment record. All data is synthetic; there is no PLC, DCS, OPC UA, MQTT, field telemetry, LLM, account, API key, backend, or external store.
- Keep physical and twin truth in `src/engine`, the experiment narrative in `src/sources.ts`, and the Turkish and English surface in `src/i18n.ts`. The twin is a model of the circuit, not a live link to one.
- A change reaches the system only through the modelled sensor path, and the human approval step is a real gate in the record. A prediction that the twin produced must remain distinguishable from an observed outcome after the run.
- Keep Turkish and English controls, narratives and explanations equivalent. Label the synthetic nature of the circuit and its limits; do not present the twin output as a real industrial control result.
- Verify `npm run validate` and review `git diff --check` before handoff.
- Local work only unless the user authorizes external publication. Preserve unrelated work and processes.
