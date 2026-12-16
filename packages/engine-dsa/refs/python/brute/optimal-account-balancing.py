from typing import List


def solve(transactions: List[List[int]]) -> int:
    bal = [0] * 12
    for frm, to, amount in transactions:
        bal[frm] += amount
        bal[to] -= amount
    debts = [x for x in bal if x != 0]

    def settle(start: int) -> int:
        best = float('inf')
        while start < len(debts) and debts[start] == 0:
            start += 1
        if start == len(debts):
            return 0
        for j in range(start + 1, len(debts)):
            if debts[j] * debts[start] < 0:
                debts[j] += debts[start]
                best = min(best, 1 + settle(start + 1))
                debts[j] -= debts[start]
        return best

    return settle(0)
