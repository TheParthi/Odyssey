class Solution:
    def __init__(self):
        self.h = []

    def push(self, a1: int) -> None:
        h = self.h
        h.append(a1)
        i = len(h) - 1
        while i > 0 and h[(i - 1) >> 1] < h[i]:
            p = (i - 1) >> 1
            h[i], h[p] = h[p], h[i]
            i = p

    def top(self) -> int:
        return self.h[0]

    def pop(self) -> None:
        h = self.h
        h[0] = h[-1]
        h.pop()
        j = 0
        while 2 * j + 1 < len(h):
            c = 2 * j + 1
            if c + 1 < len(h) and h[c + 1] > h[c]:
                c += 1
            if h[j] >= h[c]:
                break
            h[j], h[c] = h[c], h[j]
            j = c

    def empty(self) -> bool:
        return len(self.h) == 0
