# Planted bug: on receive the merged clock is not ticked for the receiving node.
"""sd-088 Vector clock on receive: merge entry-wise max, then tick your own entry."""


def _js(x):
    return str(int(x)) if float(x).is_integer() else repr(x)


def solve(input):
    node = input["node"]
    clock = dict(input["clock"])
    out = []
    for e in input["events"]:
        if not isinstance(e, str):
            recv = e["recv"]
            if recv.get(node, 0) > clock.get(node, 0):
                raise ValueError(f"Message claims more of {node}'s own entry than {node} has produced")
            for k, v in recv.items():
                clock[k] = max(clock.get(k, 0), v)
        if isinstance(e, str):
            clock[node] = clock.get(node, 0) + 1
        out.append(",".join(f"{k}:{_js(clock[k])}" for k in sorted(clock) if clock[k] > 0))
    return out
