def solve(a: float, b: float) -> float:
    gap = abs(a - b)
    big = (a + b + gap) / 2
    return big
