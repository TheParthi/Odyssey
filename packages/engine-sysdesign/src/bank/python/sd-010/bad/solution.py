# Planted bug: an alias target is not normalised (case and trailing dot kept).
"""sd-010 CNAME chains: follow aliases to an address, stopping on a loop, a missing name or too many hops."""


def normalise(name):
    """DNS names compare case-insensitively, and "example.com." equals "example.com"."""
    n = name.strip().lower()
    return n[:-1] if n.endswith(".") else n


def solve(input):
    hops = input["maxHops"]
    whole = not isinstance(hops, bool) and (isinstance(hops, int) or (isinstance(hops, float) and hops.is_integer()))
    if not whole or hops < 0:
        raise ValueError("maxHops must be a whole number ≥ 0")
    table = {}
    for r in input["records"]:
        key = normalise(r["name"])
        if key in table:
            raise ValueError(f"{key} has more than one record; a CNAME must be the only record for its name")
        table[key] = r
    chain, seen = [], set()
    name = normalise(input["query"])
    while True:
        if name in seen:
            return {"chain": chain + [name], "address": None, "error": "loop"}
        seen.add(name)
        chain.append(name)
        record = table.get(name)
        if record is None:
            return {"chain": chain, "address": None, "error": "missing"}
        if record["type"] == "A":
            return {"chain": chain, "address": record["address"], "error": None}
        if len(chain) > hops:
            return {"chain": chain, "address": None, "error": "too-many-hops"}
        name = record["target"]
