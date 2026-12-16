class Solution:
    def __init__(self, max: int):
        self.size = max
        self.ring = list(range(max))
        self.used = [False] * max
        self.head = 0
        self.count = max

    def get(self) -> int:
        if self.count == 0:
            return -1
        num = self.ring[self.head]
        self.head = (self.head + 1) % self.size
        self.count -= 1
        self.used[num] = True
        return num

    def release(self, a1: int) -> None:
        if self.used[a1]:
            self.used[a1] = False
            self.ring[(self.head + self.count) % self.size] = a1
            self.count += 1

    def check(self, a1: int) -> bool:
        return not self.used[a1]
