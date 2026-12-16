def solve(n: int) -> int:
    s = str(n)
    ln = len(s)
    if ln % 2 == 1:
        return int('1' + '0' * ((ln + 1) // 2) + '1' * ((ln - 1) // 2))
    half = ln // 2
    ev = [0]
    for p in range(ln):
        ev.append(ev[p] + (1 if int(s[p]) % 2 == 0 else 0))
    if ev[ln] == half:
        return n
    for i in range(ln - 1, -1, -1):
        for d in range(int(s[i]) + 1, 10):
            e = half - ev[i] - (1 if d % 2 == 0 else 0)
            o = half - (i - ev[i]) - (1 if d % 2 == 1 else 0)
            if e >= 0 and o >= 0:
                return int(s[:i] + str(d) + '0' * e + '1' * o)
    return int('1' + '0' * (half + 1) + '1' * half)
