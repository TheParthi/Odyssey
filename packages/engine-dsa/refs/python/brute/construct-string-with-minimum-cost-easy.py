from typing import List


def solve(target: str, words: List[str], costs: List[int]) -> int:
    n = len(target)

    def cheapest(i: int) -> int:
        if i == n:
            return 0
        best = -1
        for w in range(len(words)):
            if target.startswith(words[w], i):
                rest = cheapest(i + len(words[w]))
                if rest != -1 and (best == -1 or costs[w] + rest < best):
                    best = costs[w] + rest
        return best

    return cheapest(0)
