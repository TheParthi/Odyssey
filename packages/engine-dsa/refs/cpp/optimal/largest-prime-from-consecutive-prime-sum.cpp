int solve(int n) {
    vector<bool> composite(n + 1, false);
    for (long long p = 2; p * p <= n; p++) {
        if (composite[p]) continue;
        for (long long m = p * p; m <= n; m += p) composite[m] = true;
    }
    long long sum = 0;
    int best = 0;
    for (int p = 2; p <= n; p++) {
        if (composite[p]) continue;
        sum += p;
        if (sum > n) break;
        if (!composite[sum]) best = (int)sum;
    }
    return best;
}
