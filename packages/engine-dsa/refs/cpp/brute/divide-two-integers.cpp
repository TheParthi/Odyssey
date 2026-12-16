int solve(long long dividend, int divisor) {
    if (dividend == -2147483648LL && divisor == -1) return 2147483647;
    bool negative = (dividend < 0) != (divisor < 0);
    long long n = llabs(dividend), d = llabs((long long)divisor), q = 0;
    while (n >= d) {
        n -= d;
        q++;
    }
    return (int)(negative ? -q : q);
}
