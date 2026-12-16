from bisect import bisect_left, insort
from typing import List


class Solution:
    def __init__(self):
        self.times = {}

    def tweet(self, a1: str, a2: int) -> None:
        insort(self.times.setdefault(a1, []), a2)

    def count(self, a1: str, a2: str, a3: int, a4: int) -> List[int]:
        size = 60 if a1 == 'minute' else 3600 if a1 == 'hour' else 86400
        counts = [0] * ((a4 - a3) // size + 1)
        lst = self.times.get(a2, [])
        k = bisect_left(lst, a3)
        while k < len(lst) and lst[k] <= a4:
            counts[(lst[k] - a3) // size] += 1
            k += 1
        return counts
