def solve(s: str) -> bool:
    def go(i: int, j: int) -> bool:
        if i >= j:
            return True
        if s[i] != s[j]:
            return False
        return go(i + 1, j - 1)

    return go(0, len(s) - 1)
