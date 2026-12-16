from typing import List


class Solution:
    def __init__(self):
        self.log = []

    def tweet(self, a1: str, a2: int) -> None:
        self.log.append((a1, a2))

    def count(self, a1: str, a2: str, a3: int, a4: int) -> List[int]:
        size = 60 if a1 == 'minute' else 3600 if a1 == 'hour' else 86400
        counts = []
        frm = a3
        while frm <= a4:
            to = min(frm + size - 1, a4)
            c = 0
            for who, t in self.log:
                if who == a2 and frm <= t <= to:
                    c += 1
            counts.append(c)
            frm += size
        return counts
