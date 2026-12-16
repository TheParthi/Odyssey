def solve(s: str) -> str:
    pieces = []
    start = bal = 0
    for i, ch in enumerate(s):
        bal += 1 if ch == '(' else -1
        if bal == 0:
            pieces.append(s[start:i + 1])
            start = i + 1
    return ''.join(p[1:-1] for p in pieces)
