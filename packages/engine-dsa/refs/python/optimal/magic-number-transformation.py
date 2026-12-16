def solve(n: int) -> int:
    result = 0
    for i, ch in enumerate(str(n)):
        d = int(ch)
        if 9 - d < d and not (i == 0 and d == 9):
            d = 9 - d
        result = result * 10 + d
    return result
