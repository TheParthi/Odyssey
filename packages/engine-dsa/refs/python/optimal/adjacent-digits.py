def solve(a: int, b: int) -> int:
    totals = []
    for x in (b, a - 1):
        if x <= 0:
            totals.append(x + 1)
            continue
        d = [int(c) for c in str(x)]
        L = len(d)
        count = 1
        for k in range(1, L):
            count += 9 ** k
        prev = -1
        ok = True
        for i in range(L):
            lo = 1 if i == 0 else 0
            choices = max(0, d[i] - lo)
            if lo <= prev < d[i]:
                choices -= 1
            count += choices * 9 ** (L - 1 - i)
            if d[i] == prev:
                ok = False
                break
            prev = d[i]
        if ok:
            count += 1
        totals.append(count)
    return totals[0] - totals[1]
