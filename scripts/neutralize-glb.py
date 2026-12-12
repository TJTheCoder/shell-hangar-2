#!/usr/bin/env python3
"""Remove embedded textures and replace materials with one neutral schematic material in a local GLB."""
import argparse
import json
import struct
from pathlib import Path

JSON_CHUNK = 0x4E4F534A
BIN_CHUNK = 0x004E4942


def pad(data: bytes, fill: bytes) -> bytes:
    return data + fill * ((-len(data)) % 4)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    source = args.input.read_bytes()
    magic, version, total_length = struct.unpack_from("<III", source, 0)
    if magic != 0x46546C67 or version != 2 or total_length != len(source):
        raise SystemExit("Input is not a complete GLB 2.0 file.")
    json_length, json_type = struct.unpack_from("<II", source, 12)
    if json_type != JSON_CHUNK:
        raise SystemExit("GLB JSON chunk is missing.")
    document = json.loads(source[20:20 + json_length].decode("utf-8"))
    binary_header = 20 + json_length
    binary_length, binary_type = struct.unpack_from("<II", source, binary_header)
    if binary_type != BIN_CHUNK:
        raise SystemExit("GLB binary chunk is missing.")
    binary = source[binary_header + 8:binary_header + 8 + binary_length]
    image_views = {image["bufferView"] for image in document.get("images", []) if "bufferView" in image}
    views = document.get("bufferViews", [])
    kept = []
    rewritten = bytearray()
    removed_bytes = 0
    for old_index, view in enumerate(views):
        start = int(view.get("byteOffset", 0))
        size = int(view["byteLength"])
        if old_index in image_views:
            removed_bytes += size
            continue
        rewritten.extend(b"\0" * ((-len(rewritten)) % 4))
        view["byteOffset"] = len(rewritten)
        rewritten.extend(binary[start:start + size])
        kept.append(view)
    remap = {old_index: new_index for new_index, old_index in enumerate(i for i in range(len(views)) if i not in image_views)}
    for accessor in document.get("accessors", []):
        if "bufferView" in accessor:
            accessor["bufferView"] = remap[accessor["bufferView"]]
        sparse = accessor.get("sparse", {})
        for key in ("indices", "values"):
            if "bufferView" in sparse.get(key, {}):
                sparse[key]["bufferView"] = remap[sparse[key]["bufferView"]]
    document["bufferViews"] = kept
    document.pop("images", None)
    document.pop("textures", None)
    document.pop("samplers", None)
    document["materials"] = [{
        "name": "Shell Hangar Neutral Steel",
        "pbrMetallicRoughness": {"baseColorFactor": [0.56, 0.60, 0.61, 1], "metallicFactor": 0.68, "roughnessFactor": 0.42},
        "doubleSided": True,
    }]
    for mesh in document.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            primitive["material"] = 0
    document.get("buffers", [{}])[0]["byteLength"] = len(rewritten)
    json_chunk = pad(json.dumps(document, separators=(",", ":")).encode("utf-8"), b" ")
    bin_chunk = pad(bytes(rewritten), b"\0")
    chunks = struct.pack("<II", len(json_chunk), JSON_CHUNK) + json_chunk + struct.pack("<II", len(bin_chunk), BIN_CHUNK) + bin_chunk
    output = struct.pack("<III", 0x46546C67, 2, 12 + len(chunks)) + chunks
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_bytes(output)
    vertex_count = sum(accessor.get("count", 0) for mesh in document.get("meshes", []) for primitive in mesh.get("primitives", []) if (accessor := document.get("accessors", [])[primitive["attributes"]["POSITION"]]))
    triangle_count = 0
    for mesh in document.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            if "indices" in primitive:
                triangle_count += document["accessors"][primitive["indices"]]["count"] // 3
            else:
                triangle_count += document["accessors"][primitive["attributes"]["POSITION"]]["count"] // 3
    print(json.dumps({"input_bytes": len(source), "output_bytes": len(output), "embedded_texture_bytes_removed": removed_bytes, "textures_removed": len(image_views), "materials": len(document["materials"]), "meshes": len(document.get("meshes", [])), "position_vertex_instances": vertex_count, "triangles": triangle_count, "skeletons_preserved": len(document.get("skins", []))}, indent=2))


if __name__ == "__main__":
    main()
