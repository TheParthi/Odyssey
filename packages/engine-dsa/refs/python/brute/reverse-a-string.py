def solve(s: str) -> str:
    def rev(t: str) -> str:
        if len(t) <= 1:
            return t
        return rev(t[1:]) + t[0]

    return rev(s)
