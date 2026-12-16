from typing import List


class Solution:
    def __init__(self):
        self.by_id = {}
        self.by_key = {}

    def add(self, a1: int, a2: str, a3: int) -> None:
        self.by_id[a1] = (a2, a3)
        self._place(a1, (a2, a3))

    def get(self, a1: str, a2: int) -> List[int]:
        ids = self.by_key.get((a1, a2))
        if ids is None:
            return []
        return list(ids)

    def modify(self, a1: int, a2: int) -> None:
        typ, old = self.by_id[a1]
        self.by_key[(typ, old)].pop(a1, None)
        self.by_id[a1] = (typ, a2)
        self._place(a1, (typ, a2))

    def cancel(self, a1: int) -> None:
        typ, price = self.by_id.pop(a1)
        self.by_key[(typ, price)].pop(a1, None)

    def _place(self, oid, key):
        self.by_key.setdefault(key, {})[oid] = True
