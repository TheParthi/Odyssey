from typing import List


class MyCalendarThree:
    def __init__(self):
        self.events = []

    def book(self, start: int, end: int) -> int:
        self.events.append((start, end))
        best = 0
        for p, _ in self.events:
            cover = 0
            for s, e in self.events:
                if s <= p < e:
                    cover += 1
            best = max(best, cover)
        return best


def solve(books: List[List[int]]) -> List[int]:
    cal = MyCalendarThree()
    return [cal.book(start, end) for start, end in books]
