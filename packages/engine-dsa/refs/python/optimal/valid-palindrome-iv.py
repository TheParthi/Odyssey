def solve(s: str) -> bool:
    i, j, ops = 0, len(s) - 1, 0
    while i < j:
        if s[i] != s[j]:
            ops += 1
        if ops > 2:
            return False
        i += 1
        j -= 1
    return True
