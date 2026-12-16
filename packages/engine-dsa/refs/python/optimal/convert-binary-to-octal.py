def solve(s: str) -> str:
    out = []
    group, weight = 0, 1
    for i in range(len(s) - 1, -1, -1):
        group += (ord(s[i]) - 48) * weight
        weight *= 2
        if weight == 8 or i == 0:
            out.append(str(group))
            group, weight = 0, 1
    res = ''.join(reversed(out))
    start = 0
    while start < len(res) - 1 and res[start] == '0':
        start += 1
    return res[start:]
