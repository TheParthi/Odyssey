def solve(n: int) -> bool:
    def go(d: int) -> bool:
        if d * d > n:
            return True
        if n % d == 0:
            return False
        return go(d + 1)

    return n >= 2 and go(2)
