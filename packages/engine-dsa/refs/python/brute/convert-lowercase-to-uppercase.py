def solve(ch: str) -> str:
    lower = "abcdefghijklmnopqrstuvwxyz"
    upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    for i in range(len(lower)):
        if lower[i] == ch:
            return upper[i]
    return ch
