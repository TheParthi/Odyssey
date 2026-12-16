class Solution:
    def __init__(self, compressed: str):
        self.letters = []
        self.counts = []
        i, n = 0, len(compressed)
        while i < n:
            ch = compressed[i]
            i += 1
            count = 0
            while i < n and '0' <= compressed[i] <= '9':
                count = count * 10 + int(compressed[i])
                i += 1
            self.letters.append(ch)
            self.counts.append(count)
        self.g = 0

    def next(self) -> str:
        if self.g >= len(self.letters):
            return ' '
        ch = self.letters[self.g]
        self.counts[self.g] -= 1
        if self.counts[self.g] == 0:
            self.g += 1
        return ch

    def hasNext(self) -> bool:
        return self.g < len(self.letters)
