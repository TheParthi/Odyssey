from typing import List


class MyCalendarTwo:
    def __init__(self):
        self.events = []

    def book(self, start: int, end: int) -> bool:
        for i in range(len(self.events)):
            for j in range(i + 1, len(self.events)):
                lo = max(self.events[i][0], self.events[j][0], start)
                hi = min(self.events[i][1], self.events[j][1], end)
                if lo < hi:
                    return False
        self.events.append((start, end))
        return True


def solve(books: List[List[int]]) -> List[bool]:
    cal = MyCalendarTwo()
    return [cal.book(start, end) for start, end in books]
