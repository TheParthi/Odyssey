def solve(n: str) -> str:
    length = len(n)
    value = int(n)
    half = int(n[: (length + 1) // 2])
    cands = [10 ** length + 1, 10 ** (length - 1) - 1]
    for delta in (-1, 0, 1):
        left = str(half + delta)
        cands.append(int(left + left[: length // 2][::-1]))
    best = -1
    for x in cands:
        if x != value and (best == -1 or abs(x - value) < abs(best - value) or (abs(x - value) == abs(best - value) and x < best)):
            best = x
    return str(best)
