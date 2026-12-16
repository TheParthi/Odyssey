class Solution:
    def __init__(self):
        self.items = []

    def push(self, a1: int) -> None:
        self.items.append(a1)

    def _best(self) -> int:
        at = 0
        for k in range(1, len(self.items)):
            if self.items[k] > self.items[at]:
                at = k
        return at

    def top(self) -> int:
        return self.items[self._best()]

    def pop(self) -> None:
        self.items.pop(self._best())

    def empty(self) -> bool:
        return len(self.items) == 0
