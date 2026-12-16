# Planted bug: a rejected request still consumes quota on the levels below the full one (check and consume in one pass).
"""sd-033 Hierarchical quotas: a request counts against its key and every ancestor; any full level rejects it."""


def solve(input):
    nodes = input["nodes"]
    by_id = {n["id"]: n for n in nodes}
    if len(by_id) != len(nodes):
        raise ValueError("Node ids must be unique")

    def chain_of(key):
        cur = by_id.get(key)
        if cur is None:
            raise ValueError(f"Unknown key {key}")
        chain = []
        while cur is not None:
            if any(c is cur for c in chain):
                raise ValueError("Quota tree has a cycle")
            chain.append(cur)
            if cur.get("parent") is None:
                break
            p = by_id.get(cur["parent"])
            if p is None:
                raise ValueError(f"Unknown parent {cur['parent']}")
            cur = p
        return chain

    used = {n["id"]: 0 for n in nodes}
    results = []
    for key in input["requests"]:
        chain = chain_of(key)
        full = None
        for n in chain:
            if used[n["id"]] >= n["limit"]:
                full = n
                break
            used[n["id"]] += 1
        if full is not None:
            results.append(f"rejected:{full['id']}")
            continue
        results.append("ok")
    return {"results": results, "usage": [[k, v] for k, v in sorted(used.items())]}
