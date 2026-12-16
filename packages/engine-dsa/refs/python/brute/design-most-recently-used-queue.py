from typing import Any, List, Optional


class BruteMRUQueue:
    def __init__(self, n):
        self.items = list(range(1, n + 1))

    def fetch(self, k):
        value = self.items[k - 1]
        for i in range(k - 1, len(self.items) - 1):
            self.items[i] = self.items[i + 1]
        self.items[len(self.items) - 1] = value
        return value


def solve(n: int, fetches: List[int]) -> List[int]:
    queue = BruteMRUQueue(n)
    results = []
    for k in fetches:
        results.append(queue.fetch(k))
    return results
