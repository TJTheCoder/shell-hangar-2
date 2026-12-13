# Project Lailah geometry review

## Identity and source confidence

The selected local source is `dl039100.wimdo`, identified by the pinned game resource list as model `AS0430 Lailah ST`, level 30. The exported node is `Lailah_30`. This gives **high resource-identity confidence**. I did not have an independently verified in-game screenshot/reference to compare against, so visual identity and exact pose are **not independently verified**.

The matching local texture reference `/chr/cmntex/50/503bb95e_h.wismt` remains anomalous at 3,856 bytes, below the converter's 524,288-byte expectation. Searches of the available version-matched extracted files found no intact replacement. The original model was not modified, and the prior textured diagnostic export is not considered a verified original appearance.

## Texture-independent export

The `xc3_gltf` converter did not expose a geometry-only switch. A clean post-processing adapter, `scripts/neutralize-glb.py`, removes embedded image/texture payloads and replaces source materials with a neutral steel PBR material. It preserves the source geometry, skin, node transforms, and mesh names. The diagnostic 13.17 MB GLB becomes approximately 1.10 MB: 14 embedded images and about 12.07 MB of image payload removed; 51 meshes, 158 nodes, one skin, 572,003 position-vertex instances, and 11,010 triangles retained. The file is generated locally and is not committed or deployed.

The neutral render shows an upright, compact mechanical humanoid form with paired arms and legs and broad rear/shoulder assemblies. No obvious missing limb or broken transform is visible in the supplied views. Since the source mesh is heavily segmented and no independent game screenshot was available, this is a geometry sanity check, not proof of exact visual fidelity or completeness. The model has no embedded animations.

## Mesh-to-structure assignment

Mesh groups are assigned by weighted skeleton joints. The original skin is preserved; the viewer does not reparent skinned meshes. Both arms and both legs each map to one logical Shell structure. Left/right use the Shell's own perspective.

| Shell structure | Skeleton names used for mapping |
|---|---|
| Hull | `JD_hip`, `JU_spA/B/C`, `JU_seat`, `EX_chstA/B`, `EX_dark` |
| Left Arm | `JU_shol_L`, `JU_arm_L`, `JU_elbA/B_L`, `JU_hand_L`, left finger joints, `TW_arm_L`, `EX_amorE/F_L`, `EX_sholA/B_L` |
| Right Arm | Corresponding `_R` shoulder, arm, elbow, hand, finger, and armor joints |
| Legs | `JD_tg_L/R`, `JD_leg_L/R`, foot, heel, and toe joints |
| Back | `JU_backA/B/C`, `JU_backD/E/F_L/R`, wing/sky/slmt and `JU_swngA-F`, `WH_Tire01/02` |
| Disk | `JU_head` |
| Core | Original model has no separate Core mesh; viewer uses an internal marker at the skinned geometry center and reads the authoritative Shell Core state |

The mapping is a practical visual grouping based on skeleton weights, not a claim that each source submesh corresponds to one gameplay structure. The source mesh naming includes weapon material groups, enabling the hide-weapons control; exact weapon visibility has not been cross-checked against a game capture.

## Viewer behavior and distribution

The single-page Shell workspace lazily loads a user-selected GLB with `GLTFLoader.parseAsync` from a browser `File`. The selected file is not uploaded. Construct, Faces, and Lailah 3D remain in the existing workspace; Faces retains its rules-accurate Shell face model. Lailah 3D supports orthographic three-quarter/front/rear/left/right/top presets, drag rotation, wheel zoom, reset, mesh selection, synchronized structure selection, highlight, damage/destruction appearance, a Core marker, and hide-weapons. Ordinary users retain the existing SVG/Construct view and do not need a model file.

No game-derived GLB, texture, screenshot, or temporary extraction output is present in the repository or included in the public deployment. The clean postprocessor is source code only.

## Release-preparation status (2026-12-13)

A targeted search of `/tmp`, the XCX tools workspace, and this repository found no remaining `.glb`/`.gltf` for `Lailah_30` or `dl039100`; only the earlier audit report remains. The reported neutralized ~1.10 MB GLB has therefore not been deleted from the project (it was never committed), but it is not currently available in these workspaces to integrate or capture. The only model available to the public app is the original project-authored Foundry Shell at `public/models/arcane-foundry-shell.obj`, which loads automatically.

The public redistribution right for the extracted Lailah geometry has not been established. Keep the Foundry model as the automatic public asset until both the optimized model is available again and public redistribution is authorized. If later supplied or re-extracted, it can be evaluated in the existing viewer; no local-file picker or viewer rewrite is needed.
