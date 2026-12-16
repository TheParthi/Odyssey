from typing import List


def solve(candies: List[int], costs: List[int]) -> int:
    tags = 0
    prices = []
    for i in range(len(candies)):
        prices = [c for c in prices if c % costs[i] == 0 and candies[i] % (c // costs[i]) == 0]
        if not prices:
            tags += 1
            for d in range(1, candies[i] + 1):
                if candies[i] % d == 0:
                    prices.append(costs[i] * d)
    return tags
