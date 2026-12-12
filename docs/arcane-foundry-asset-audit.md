# Project Lailah asset audit

## Finding

The level 30 Lailah ST entry is identifiable in local extracted table metadata from the separate read-only XCX workspace at `/home/tanuj/xcx-mods`. `work/betrayal/prototype/text/CHR_DlList_ms.json` maps string row 124 to **AS0430 Lailah ST**. `work/betrayal/prototype/common/CHR_DlList.json` row 120 points to level 30, resource `dl039100`, animation `dl039100`, parts `parts_dl039100`, CEA `dl039100`, and mesh effects `mesh_dl039100`.

Those table records establish the model resource identifier, but the associated model data is not present in the checked local files. In particular, there is no `dl039100.wimdo`, matching rig/skeleton, `parts_dl039100.ces`, or `mesh_dl039100.ces` under the local extracted XCX workspace, and no GLB/glTF export exists there. The few extracted character models are unrelated resources, including `dl719100.wimdo` and `dl080110.wimdo`.

The XCX workspace also contains `work/betrayal/xc3_lib/xc3_gltf`, whose README explicitly lists XCX and XCX Definitive Edition support and exports `.wimdo` assets to glTF or GLB, including mesh attributes, skeletons, skin weights, materials, and textures. This is a viable conversion path in principle. There is no prebuilt `xc3_gltf` binary in the workspace; an offline build attempt failed because the Rust `arbitrary` dependency is not cached. The read-only extraction pipeline at `work/simulated-online-recomp/tools/extract_xcx.py` expects base/update inputs and local keys, while `work/XbxDeTool` extracts `.arh`/`.ard` members and XBC1 wrappers. The Lailah `.wimdo` and its referenced parts/mesh resources are still absent from the checked extracted files, so the converter cannot yet be run on that model. Its geometry, hierarchy, materials, skeleton, texture set, and standing pose could not be verified. The model could be web-rendered if its game asset is extracted for private use, but the public deployment still needs an authorized distributable asset.

## Production decision

The actual game archive is available on the local mounted drive, but this public Vercel application must not redistribute proprietary game assets without confirmed permission. No game archive was copied or modified, and no proprietary asset was added to Shell Hangar. The production workspace uses an original, lightweight interactive SVG schematic instead. Its logical structure groups map to the approved Shell structures, while the separate Faces view uses the approved six-face mapping and reads the same live structural state.

The schematic is a 2D accessible fallback, not an extracted Lailah model or a 3D renderer. It has no camera presets, mesh hit testing, orbit controls, or actual model geometry. If a privately supplied, authorized glTF is made available later, it can be investigated separately without committing it to the public deployment.
