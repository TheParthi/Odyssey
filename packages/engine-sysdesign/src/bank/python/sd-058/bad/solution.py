# Planted bug: values are compared by their text, so the number 1 and the string "1" share a run.
"""sd-058 Run-length encoding: consecutive equal values (same type) collapse into [value, count]."""


def same(a, b):
    """JS ===: strings equal as text, numbers equal as numbers, never a string and a number."""
    return str(a) == str(b)


def solve(input):
    values = input["values"]
    runs = []
    for v in values:
        if runs and same(runs[-1][0], v):
            runs[-1][1] += 1
        else:
            runs.append([v, 1])
    return {"runs": runs, "valuesPerRun": len(values) / len(runs) if runs else 0}
