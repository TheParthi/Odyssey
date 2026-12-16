def solve(a: int, b: int) -> int:
    count = 0
    for x in range(a, b + 1):
        seen = [False] * 10
        ok = True
        rest = x
        while rest > 0 and ok:
            digit = rest % 10
            if seen[digit]:
                ok = False
            seen[digit] = True
            rest //= 10
        if ok:
            count += 1
    return count
