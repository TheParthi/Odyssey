# Planted bug: the recovered block is OR-ed instead of XOR-ed with the surviving blocks.
"""sd-073 XOR parity recovery: parity XOR every surviving block leaves the one missing block."""


def is_byte(x):
    return not isinstance(x, bool) and isinstance(x, (int, float)) and x == int(x) and 0 <= x <= 255


def solve(input):
    blocks, parity = input["blocks"], input["parity"]
    missing = sum(1 for b in blocks if b is None)
    if missing != 1:
        raise ValueError(f"XOR parity can rebuild exactly one missing block; {missing} are missing")
    n = len(parity)
    for b in blocks + [parity]:
        if b is not None and (len(b) != n or not all(is_byte(x) for x in b)):
            raise ValueError("Blocks must be byte arrays of equal length")
    out = [int(x) for x in parity]
    for b in blocks:
        if b is None:
            continue
        for j in range(n):
            out[j] |= int(b[j])
    return out
