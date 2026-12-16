def solve(n: int) -> int:
    memo = {}

    def fib(k: int) -> int:
        if k <= 1:
            return k
        if k in memo:
            return memo[k]
        value = fib(k - 1) + fib(k - 2)
        memo[k] = value
        return value

    return fib(n)
