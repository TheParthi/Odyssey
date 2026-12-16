def solve(l: int, r: int) -> int:
    total = 0
    for i in range(l, r + 1):
        total += i
    return total
