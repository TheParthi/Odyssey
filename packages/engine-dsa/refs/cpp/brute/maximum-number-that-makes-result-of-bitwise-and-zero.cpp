int solve(int n) {
    long long x = (long long)n + 1;
    long long acc = -1;
    while (acc != 0) {
        x = x - 1;
        acc = x;
        for (long long j = x + 1; j <= n; j++) acc &= j;
    }
    return (int)x;
}
