int solve(int s) {
    const int top = 10;
    long long orSum[top + 1] = {0};
    for (int m = 1; m <= top; m++) {
        long long add = m - 1;
        for (int x = 0; x < m - 1; x++) add += 2LL * ((m - 1) | x);
        orSum[m] = orSum[m - 1] + add;
    }
    int lo = 1, hi = top;
    while (lo < hi) {
        int mid = (lo + hi + 1) / 2;
        long long total = (long long)mid * (mid - 1) / 2 * orSum[mid];
        if (total <= s) lo = mid; else hi = mid - 1;
    }
    return lo;
}
