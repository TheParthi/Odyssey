from typing import List


def solve(candies: List[int], k: int) -> int:
    count = {}
    for x in candies:
        count[x] = count.get(x, 0) + 1

    def take(x: int) -> None:
        count[x] -= 1
        if count[x] == 0:
            del count[x]

    for j in range(k):
        take(candies[j])
    best = len(count)
    for i in range(k, len(candies)):
        take(candies[i])
        back = candies[i - k]
        count[back] = count.get(back, 0) + 1
        best = max(best, len(count))
    return best
