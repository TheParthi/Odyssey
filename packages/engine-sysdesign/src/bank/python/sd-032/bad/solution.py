# Planted bug: a removed field is reported as an error even when its number was reserved.
"""sd-032 Protobuf schema evolution: removed numbers must be reserved, types must not change, renames warn."""


def solve(input):
    old, nxt = input["old"], input["next"]
    for schema in (old, nxt):
        if len({f["number"] for f in schema}) != len(schema):
            raise ValueError("Field numbers must be unique within a schema")
    by_num = {f["number"]: f for f in nxt}
    reserved = set(input["reserved"])
    errors, warnings = [], []
    for o in old:
        n = by_num.get(o["number"])
        num = o["number"]
        if n is None:
            if True:
                errors.append((num, f"field {num} ({o['name']}) removed without reserving its number"))
        else:
            if n["type"] != o["type"]:
                errors.append((num, f"field {num} type changed {o['type']} → {n['type']}"))
            if n["name"] != o["name"]:
                warnings.append((num, f"field {num} renamed {o['name']} → {n['name']} (breaks JSON clients)"))
    for n in nxt:
        if n["number"] in reserved:
            errors.append((n["number"], f"field {n['number']} ({n['name']}) uses a reserved number"))

    def order(xs):
        return [m for _, m in sorted(xs, key=lambda x: x[0])]

    return {"compatible": not errors, "errors": order(errors), "warnings": order(warnings)}
