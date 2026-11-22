/**
 * dsh-qiushi-ptc-team — the package's content is its `dsh.bundle.patch` document plus
 * the one prompt row it mounts from `src/methodology.js`.
 *
 * The preset this bundle contributes is generated into `cordis.patch.yml`; nothing else
 * here exports runtime API. What the preset changes relative to `dsh-zcode-ptc-team`:
 *
 * - One extra prompt section, `qiushi:methodology`, carrying the 求是 methodology as
 *   distilled rules rather than as ten invocable skills. It renders before the persona.
 * - Nothing else. The delegation gates, the PTC presentation, the direct-tool list, and
 *   the catalog row all arrive unchanged from the bundles this one derives from.
 *
 * What it deliberately does not do: ship the upstream `qiushi-skill` skill tree. A skill
 * is loaded on demand and costs a tool call and a context switch to reach; these five
 * rules decide what the agent does before any tool is chosen, which is the one place a
 * skill cannot sit.
 * @module dsh-qiushi-ptc-team
 */

export {}
