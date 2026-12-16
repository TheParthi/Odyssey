def solve(ch: str) -> str:
    lower = 'abcdefghijklmnopqrstuvwxyz'
    upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    for k in range(26):
        if lower[k] == ch:
            return upper[k]
        if upper[k] == ch:
            return lower[k]
    return ch
