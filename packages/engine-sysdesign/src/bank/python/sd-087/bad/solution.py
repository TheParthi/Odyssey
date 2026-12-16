# Planted bug: nodes present only in clock b are ignored.
"""sd-087 Compare vector clocks: before, after, equal or concurrent (missing entries count as 0)."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    a, b = input["a"], input["b"]
    for c in (a, b):
        for v in c.values():
            if not _is_whole(v) or v < 0:
                raise ValueError("Counters must be non-negative integers")
    a_less = b_less = False
    for node in a:
        x, y = a.get(node, 0), b.get(node, 0)
        if x < y:
            a_less = True
        if y < x:
            b_less = True
    if a_less and b_less:
        return "concurrent"
    return "before" if a_less else "after" if b_less else "equal"
