def solve(s: str) -> int:
    n = len(s)
    rev = ''
    for k in range(n - 1, -1, -1):
        rev += s[k]
    for i in range(n):
        if s[i] == rev[i]:
            return i
    return -1
