# Planted bug: on equal keys the older copy is kept instead of the newer one.
"""sd-055 Merge two SSTables: a linear merge where the newer copy of a key wins; tombstones vanish at the bottom."""


def solve(input):
    newer, older, bottommost = input["newer"], input["older"], input["bottommost"]
    for name, t in (("newer", newer), ("older", older)):
        for j in range(1, len(t)):
            if t[j - 1][0] >= t[j][0]:
                raise ValueError(f"{name} must be sorted with unique keys")
    out = []

    def emit(e):
        if not (e[1] is None and bottommost):
            out.append(e)

    i = j = comparisons = 0
    while i < len(newer) and j < len(older):
        a, b = newer[i], older[j]
        comparisons += 1
        if a[0] < b[0]:
            emit(a)
            i += 1
        elif b[0] < a[0]:
            emit(b)
            j += 1
        else:
            emit(b)
            i += 1
            j += 1
    for e in newer[i:]:
        emit(e)
    for e in older[j:]:
        emit(e)
    return {"entries": out, "comparisons": comparisons}
