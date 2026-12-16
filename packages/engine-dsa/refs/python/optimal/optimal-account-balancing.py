from typing import List


def solve(transactions: List[List[int]]) -> int:
    bal = [0] * 12
    for frm, to, amount in transactions:
        bal[frm] += amount
        bal[to] -= amount
    debts = [x for x in bal if x != 0]
    m = len(debts)
    full = (1 << m) - 1
    sm = [0] * (full + 1)
    groups = [0] * (full + 1)
    for mask in range(1, full + 1):
        low = (mask & -mask).bit_length() - 1
        sm[mask] = sm[mask ^ (1 << low)] + debts[low]
        g = 0
        for i in range(m):
            if (mask >> i) & 1:
                g = max(g, groups[mask ^ (1 << i)])
        groups[mask] = g + (1 if sm[mask] == 0 else 0)
    return m - groups[full]
