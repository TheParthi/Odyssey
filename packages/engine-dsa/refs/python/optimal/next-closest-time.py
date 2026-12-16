def solve(time: str) -> str:
    digits = sorted(set(time.replace(':', '')))
    t = list(time)
    for pos in (4, 3, 1, 0):
        limit = '2' if pos == 0 else ('3' if t[0] == '2' else '9') if pos == 1 else '5' if pos == 3 else '9'
        nxt = next((d for d in digits if t[pos] < d <= limit), '')
        if nxt:
            t[pos] = nxt
            return ''.join(t)
        t[pos] = digits[0]
    return ''.join(t)
