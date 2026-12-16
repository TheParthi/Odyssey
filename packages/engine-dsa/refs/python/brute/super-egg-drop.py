def solve(eggs: int, floors: int) -> int:
    def drops(e: int, f: int) -> int:
        if f == 0:
            return 0
        if e == 1:
            return f
        best = f
        for x in range(1, f + 1):
            best = min(best, 1 + max(drops(e - 1, x - 1), drops(e, f - x)))
        return best

    return drops(eggs, floors)
