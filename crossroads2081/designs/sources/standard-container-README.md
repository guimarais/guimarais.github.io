# Standard container — throwaway appearance prototype

**Question:** what shared container silhouette should establish the Crossroads 2081 toyline's visual language before composing the LEO base?

The creator redirected the active study from station composition to a single container on 29 November 2026. This is an appearance study of one unpressurised equipment container, not a new container standard or a crew pressure module. The accepted 4 × 3 × 3 m maximum envelope corresponds to approximately 55.6 × 41.7 × 41.7 mm at 1:72, including its carrier structure.

## View

Double-click [index.html](index.html), or from the repository root run:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/assets/prototypes/standard-container/?variant=C`.

The floating bar and left/right keys switch three structurally different treatments. URL parameter `variant=A`, `B` or `C` retains the choice on reload. State is in memory; switching records the relevant proposal in the state panel. There is no application or production build; review controls only appear on local/file viewing.

| Variant | Structural appearance | Tradeoff |
|---|---|---|
| A — Open frame | Separate cuboid cage around a recessed equipment case | Shows payload/frame separation; can become busy or obstruct access at this scale. |
| B — Smooth shell | Continuous white shell with integrated corner nodes | Clean graphic identity; needs functional distinctions to stay legible across module types. |
| C — End collars | Repeated squared end frames and a lighter middle bay | Strong repeatable family silhouette; collar depth must leave useful access and internal space. |

## Proposed direction and status

**Recommendation: C, awaiting creator review.** The repeated end frames could identify the shared system while allowing pressure vessels, equipment cases and tank inserts to look different. This is an editorial design judgment; no selected winner, connector design or operational result has been validated. The three alternatives remain primary-source exploration material.

Archive branch: `codex/prototype-container-design`. This branch contains both the held base studies and the container studies; the accepted brief remains unchanged.

Every option proposes eight protected corner nodes, a recessed top grapple, a broad side access panel and separate utility connection. These are visual ideas only: exact latch, grapple, hinge, lock, pressure passage and service geometry, loads and tolerances remain open. Protrusions should fit inside the accepted maximum envelope; the generated pictures do not prove dimensional compliance.

## Identity and source artifacts

The approved source is [option C — Open crossroads](../../branding/selected-logo-board.png): cyan routes, warm orange upper-right route, simple navy lettering and white space. Predominantly white hardware is already part of the vehicle brief. Small orange handling accents and the precise cyan-band placement are proposed livery rules, not newly approved standards. Exact production colours and decal masters remain open.

Images were made with the **built-in image_gen tool**, using that board as the identity reference and the earlier station render solely for material/finish continuity. The original board was preserved. Prompts and reference roles are recorded verbatim in [prompts.json](prompts.json). Final artifacts:

- [A — Open frame](a-open-frame.png)
- [B — Smooth shell](b-smooth-shell.png)
- [C — End collars](c-end-collars.png)

## Review check

All three rendered images were visually inspected against their structural briefs and the approved identity. The standalone scripts parse. Browser review confirmed A/B/C switching, arrow-key wraparound, URL updates, variant persistence on reload and state-panel updates. The viewer was visually checked in the default 860 px browser viewport; [preview.png](preview.png) records the final C view. No automated test suite was added to this throwaway artifact.

The [earlier base studies](../crossroads-leo/README.md) remain on hold. These prototypes are intended for a throwaway Git branch; no accepted product documentation or task completion status changes until a direction is selected and checked. There is no implementation issue for this appearance study, so its context and provisional verdict are captured here and in the prototype commit instead of the unrelated naming issue.
