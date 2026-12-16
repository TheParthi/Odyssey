vector<int> solve(long long n) {
    long long x = n;
    int lo = x % 10, hi = lo;
    x /= 10;
    while (x > 0) {
        int d = x % 10;
        if (d < lo) lo = d;
        if (d > hi) hi = d;
        x /= 10;
    }
    return {lo, hi};
}
