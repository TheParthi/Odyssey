class Solution:
    def __init__(self):
        self.inside = {}
        self.routes = {}

    def in_(self, a1: int, a2: str, a3: int) -> None:
        self.inside[a1] = (a2, a3)

    def out_(self, a1: int, a2: str, a3: int) -> None:
        frm, start = self.inside.pop(a1)
        key = frm + '->' + a2
        s, c = self.routes.get(key, (0, 0))
        self.routes[key] = (s + a3 - start, c + 1)

    def avg(self, a1: str, a2: str) -> float:
        s, c = self.routes[a1 + '->' + a2]
        return s / c
