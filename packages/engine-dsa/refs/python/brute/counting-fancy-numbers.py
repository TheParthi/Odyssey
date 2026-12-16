def solve(l: int, r: int) -> int:
    def is_good(num: int) -> bool:
        text = str(num)
        up = True
        down = True
        for i in range(1, len(text)):
            if text[i] <= text[i - 1]:
                up = False
            if text[i] >= text[i - 1]:
                down = False
        return up or down

    count = 0
    for x in range(l, r + 1):
        total = 0
        t = x
        while t > 0:
            total += t % 10
            t //= 10
        if is_good(x) or is_good(total):
            count += 1
    return count
