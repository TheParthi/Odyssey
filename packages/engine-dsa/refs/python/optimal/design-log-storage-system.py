from bisect import bisect_left, insort
from typing import List

CUT = {'Year': 4, 'Month': 7, 'Day': 10, 'Hour': 13, 'Minute': 16, 'Second': 19}


class Solution:
    def __init__(self):
        self.logs = []

    def put(self, a1: int, a2: str) -> None:
        insort(self.logs, (a2, a1))

    def get(self, a1: str, a2: str, a3: str) -> List[int]:
        n = CUT[a3]
        lo = a1[:n] + '0000:00:00:00:00:00'[n:]
        hi = a2[:n] + '9999:99:99:99:99:99'[n:]
        ids = []
        k = bisect_left(self.logs, (lo, -10**18))
        while k < len(self.logs) and self.logs[k][0] <= hi:
            ids.append(self.logs[k][1])
            k += 1
        ids.sort()
        return ids
