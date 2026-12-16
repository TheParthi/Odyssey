"""sd-058 Run-length encoding: consecutive equal values (same type) collapse into [value, count]."""


def same(a, b):
    """JS ===: strings equal as text, numbers equal as numbers, never a string and a number."""
    if isinstance(a, str) or isinstance(b, str):
        return isinstance(a, str) and isinstance(b, str) and a == b
    return a == b


def solve(input):
    values = input["values"]
    runs = []
    for v in values:
        if runs and same(runs[-1][0], v):
            runs[-1][1] += 1
        else:
            runs.append([v, 1])
    return {"runs": runs, "valuesPerRun": len(values) / len(runs) if runs else 0}
