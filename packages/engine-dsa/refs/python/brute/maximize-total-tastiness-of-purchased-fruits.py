from typing import List


def solve(price: List[int], tastiness: List[int], maxAmount: int, maxCoupons: int) -> int:
    n = len(price)

    def pick(i, money, coupons):
        if i == n:
            return 0
        best = pick(i + 1, money, coupons)
        if price[i] <= money:
            best = max(best, tastiness[i] + pick(i + 1, money - price[i], coupons))
        half = price[i] // 2
        if coupons > 0 and half <= money:
            best = max(best, tastiness[i] + pick(i + 1, money - half, coupons - 1))
        return best

    return pick(0, maxAmount, maxCoupons)
