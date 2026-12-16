from typing import Any, List, Optional


class Solution:
    FIELDS = ['Year', 'Month', 'Day', 'Hour', 'Minute', 'Second']

    def __init__(self):
        self.logs = []

    def put(self, a1: int, a2: str) -> None:
        self.logs.append((a1, [int(p) for p in a2.split(':')]))

    def get(self, a1: str, a2: str, a3: str) -> List[int]:
        g = Solution.FIELDS.index(a3) + 1
        s = [int(p) for p in a1.split(':')]
        e = [int(p) for p in a2.split(':')]
        ids = []
        for log_id, parts in self.logs:
            low_ok = self._compare(parts, s, g) >= 0
            high_ok = self._compare(parts, e, g) <= 0
            if low_ok and high_ok:
                ids.append(log_id)
        ids.sort()
        return ids

    @staticmethod
    def _compare(x, y, g):
        for f in range(g):
            if x[f] != y[f]:
                return x[f] - y[f]
        return 0
