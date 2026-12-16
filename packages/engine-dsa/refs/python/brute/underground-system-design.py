class Solution:
    def __init__(self):
        self.inside = {}
        self.trips = []

    def in_(self, a1: int, a2: str, a3: int) -> None:
        self.inside[a1] = (a2, a3)

    def out_(self, a1: int, a2: str, a3: int) -> None:
        frm, start = self.inside.pop(a1)
        self.trips.append((frm, a2, a3 - start))

    def avg(self, a1: str, a2: str) -> float:
        total = 0
        count = 0
        for frm, to, time in self.trips:
            if frm == a1 and to == a2:
                total += time
                count += 1
        return total / count
