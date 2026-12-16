from typing import List


def solve(x: int, prices: List[int], pages: List[int]) -> int:
    def best(i, money):
        if i == len(prices):
            return 0
        result = best(i + 1, money)
        if prices[i] <= money:
            result = max(result, pages[i] + best(i + 1, money - prices[i]))
        return result

    return best(0, x)
