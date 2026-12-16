def solve(n: int) -> int:
    count = 0
    for i in range(2, n + 1):
        prime = True
        j = 2
        while j * j <= i:
            if i % j == 0:
                prime = False
                break
            j += 1
        if prime:
            count += 1
    return count
