# Project Lailah asset audit

## Verified identification and source data

The local XCX table metadata maps resource `dl039100` to **AS0430 Lailah ST, level 30**. The user's XCI is present at `/mnt/c/Recomp/Data/Games/Xenoblade Chronicles X Definitive Edition [0100453019AA8000][US][Base+Up v1.0.1].xci`. This run used the matching Recomp merged RomFS 2.0.0 `.arh`/`.ard` archive pair rather than extracting the XCI.

The user explicitly authorized AI-assisted XbxDeTool use. The current XbxDeTool working tree at `/home/tanuj/xcx-mods/work/XbxDeTool` was inspected; extraction and all experiments were confined to `/tmp`. XbxDeTool's selective `extract-file` command successfully extracted `dl039100.wimdo`, `mesh_dl039100.ces`, `parts_dl039100.ces`, companion CEA/WIMTP/WISMT/WIEFP files, `dl039100_rig.skl`, `hkc/dl/dl039100.sar`, and 56 referenced shared textures. Neither the XCI nor Recomp files were modified, and no game assets were copied into this public repository.

Example extraction command:

```sh
dotnet XbxDeTool.dll extract-file -i /tmp/lailah-work/sts.arh -f /chr/dl/dl039100.wimdo -o /tmp/lailah-work/assets
```

## Conversion result and current blocker

`xc3_gltf` reads the extracted model but fails on `/chr/cmntex/50/503bb95e_h.wismt`: the archive entry reports 3,856 bytes on disk and zero expanded bytes, and the extracted file is zero-filled. The converter expected at least 524,288 bytes. No valid alternate copy was found in the searched local Recomp data.

For a geometry-only diagnostic, a temporary copy of a same-sized sibling texture was substituted in `/tmp` only. `xc3_gltf` then emitted a 13,174,632-byte GLB with 51 geometry objects and 159 scene nodes (bounds approximately 6.77 × 8.53 × 7.13). A local preview is `/tmp/lailah-work/Lailah_30_geometry_preview.png`. This verifies that XbxDeTool extraction and GLB geometry export work, but the substitute texture and fallback materials prevent identity and appearance confirmation. The preview does not establish that the full Lailah model is visually correct.

The next asset step is to obtain the intact matching `503bb95e_h.wismt` from a properly authorized game-data extraction, then rerun `xc3_gltf` and visually confirm the full model. The supplied XCI has not yet been extracted or compared. The test GLB and screenshot remain private under `/tmp`; neither is in the public deployment.

## Application status

The production site still uses its original accessible 2D SVG Construct schematic and rules-accurate Faces view. No 3D viewer, mesh-to-structure mapping, camera controls, or 3D damage-state interaction has been implemented. No model screenshots exist for isometric/front/rear/selected structures or mobile views. The 2D SVG remains the product fallback while a verified, distributable model is unavailable.
