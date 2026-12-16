def solve(N: int) -> int:
    def count(s):
        if len(s) == 0:
            return 0
        rest = count(s[1:])
        return 1 + rest

    return count(str(N))
