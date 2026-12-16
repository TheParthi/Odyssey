def solve(n: int) -> int:
    def steps(rest):
        if rest == 0:
            return 0
        best = float('inf')
        x = rest
        while x > 0:
            d = x % 10
            x //= 10
            if d > 0:
                best = min(best, 1 + steps(rest - d))
        return best

    return steps(n)
