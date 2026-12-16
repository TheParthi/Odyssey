def solve(N: int) -> int:
    def product(s):
        if len(s) == 1:
            return int(s)
        rest = product(s[1:])
        return int(s[0]) * rest

    return product(str(N))
