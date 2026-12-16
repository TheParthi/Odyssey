class Reader4:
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
    reader = Reader4(file)
    buf = []
    buf4 = [''] * 4
    total = 0
    while total < n:
        count = reader.read4(buf4)
        take = min(count, n - total)
        for i in range(take):
            buf.append(buf4[i])
            total += 1
        if count < 4:
            break
    return Result(total, ''.join(buf))
