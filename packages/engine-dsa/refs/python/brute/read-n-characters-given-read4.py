from typing import Any, List, Optional


class BruteReader4:
    def __init__(self, file):
        self.file = file
        self.pos = 0

    def read4(self, buf4):
        count = 0
        while count < 4 and self.pos < len(self.file):
            buf4[count] = self.file[self.pos]
            self.pos += 1
            count += 1
        return count


def solve(file: str, n: int) -> Result:
    reader = BruteReader4(file)
    all_chars = []
    buf4 = [''] * 4
    count = 4
    while count == 4:
        count = reader.read4(buf4)
        for i in range(count):
            all_chars.append(buf4[i])
    buf = []
    total = 0
    while total < n and total < len(all_chars):
        buf.append(all_chars[total])
        total += 1
    return Result(total, ''.join(buf))
