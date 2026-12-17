"""Check the four vehicle sets, including the original Meshy downloads."""
import hashlib
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "models"
STAGES = ("01-original", "02-blender", "03-meshy", "04-final")
WHEELS = {"Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"}


def check(test, message):
    if not test:
        raise ValueError(str(message))


def glb(path):
    with path.open("rb") as f:
        magic, version, length, size, kind = struct.unpack("<4sIII4s", f.read(20))
        check((magic, version, length, kind) == (b"glTF", 2, path.stat().st_size, b"JSON"), path)
        scene = json.loads(f.read(size))
        check(scene.get("meshes"), path)
        check(not any("uri" in item and not item["uri"].startswith("data:")
                      for k in ("buffers", "images") for item in scene.get(k, [])), path)
        binary, tag = struct.unpack("<I4s", f.read(8))
        check(tag == b"BIN\0" and binary + f.tell() == length, path)
    return {node.get("name") for node in scene["nodes"]}


def verify():
    cars = json.loads((ROOT / "04-final/cars.json").read_text(encoding="utf-8"))
    names = {car["file"] for car in cars}
    check(len(cars) == len(names) == 12, "Expected 12 different vehicles")
    seen = set()
    for stage in (*STAGES, "03-meshy/source"):
        folder = ROOT / stage
        check({p.stem for p in folder.glob("*.glb")} == names, folder)
        editable = stage in STAGES[1:]
        if editable:
            data = json.loads((folder / "cars.json").read_text(encoding="utf-8"))
            for k in ("file", "name", "radius"):
                check([c[k] for c in data] == [c[k] for c in cars], folder / "cars.json")
            check({p.stem for p in folder.glob("*.blend")} == names, folder)
        for name in sorted(names):
            path = folder / (name + ".glb")
            nodes = glb(path)
            digest = hashlib.sha256(path.read_bytes()).digest()
            check(digest not in seen, f"Duplicate GLB {path}")
            seen.add(digest)
            if stage not in STAGES:
                continue
            required = WHEELS | {"Chassis", "KaguraGT" if name == "Kagura-Race" else "RaceCar"}
            if editable:
                required.update({"BrakeLights", "RunningLights", "Shell", "BrakeCalipers"})
                with path.with_suffix(".blend").open("rb") as f:
                    header = f.read(7)
                    check(header.startswith((b"BLENDER", b"\x28\xb5\x2f\xfd", b"\x1f\x8b")), path)
            check(required <= nodes, f"{path} missing {required - nodes}")
        print(stage, len(names), "OK")


if __name__ == "__main__":
    verify()
