int solve(long long dividend, int divisor) {
    if (dividend == -2147483648LL && divisor == -1) return 2147483647;
    bool negative = (dividend < 0) != (divisor < 0);
    long long n = llabs(dividend);
    long long d = llabs((long long)divisor);
    long long q = 0;
    while (n >= d) {
        long long chunk = d, count = 1;
        while (chunk + chunk <= n) {
            chunk += chunk;
            count += count;
        }
        n -= chunk;
        q += count;
    }
    return (int)(negative ? -q : q);
}
