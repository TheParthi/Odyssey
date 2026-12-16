# Planted bug: a plain get returns the newest version that is not a delete marker, so a deleted key still reads.
"""sd-076 Object versioning: every put and plain delete adds a version (a delete marker); a versioned delete removes one."""


def solve(input):
    store = {}
    counter = 0
    results = []
    for o in input["ops"]:
        op = o["op"]
        versions = store.setdefault(o["key"], [])
        version = o.get("version")
        if op == "put":
            counter += 1
            versions.append({"id": f"v{counter}", "value": o["value"]})
            out = f"v{counter}"
        elif op == "list":
            out = ",".join(v["id"] + "(del)" if v["value"] is None else v["id"] for v in reversed(versions))
        elif op == "get":
            if version is None:
                v = next((x for x in reversed(versions) if x["value"] is not None), None)
            else:
                v = next((x for x in versions if x["id"] == version), None)
            if v is None:
                out = "NoSuchKey" if version is None else "NoSuchVersion"
            elif v["value"] is None:
                out = "NoSuchKey" if version is None else "MethodNotAllowed"
            else:
                out = f"{v['value']}@{v['id']}"
        elif op == "delete":
            if version is None:
                counter += 1
                versions.append({"id": f"v{counter}", "value": None})
                out = f"v{counter}"
            else:
                i = next((i for i, x in enumerate(versions) if x["id"] == version), -1)
                if i < 0:
                    out = "NoSuchVersion"
                else:
                    versions.pop(i)
                    out = f"removed {version}"
        else:
            raise ValueError(f"Unknown operation {op}")
        results.append(out)
    return results
