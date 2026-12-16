def solve(n: int) -> int:
    k = n
    while True:
        digits = str(k)
        if len(digits) % 2 == 1:
            k = 10 ** len(digits)
            continue
        even = sum(1 for ch in digits if int(ch) % 2 == 0)
        if even * 2 == len(digits):
            return k
        k += 1
