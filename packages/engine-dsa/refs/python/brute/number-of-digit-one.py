def solve(n: int) -> int:
    total = 0
    for x in range(1, n + 1):
        rest = x
        while rest > 0:
            if rest % 10 == 1:
                total += 1
            rest //= 10
    return total
