from math import gcd
from typing import List


def solve(candies: List[int], costs: List[int]) -> int:
    tags = 1
    g = candies[0] * costs[0]
    l = costs[0]
    for i in range(1, len(candies)):
        ng = gcd(g, candies[i] * costs[i])
        nl = l // gcd(l, costs[i]) * costs[i]
        if ng % nl == 0:
            g, l = ng, nl
        else:
            tags += 1
            g = candies[i] * costs[i]
            l = costs[i]
    return tags
