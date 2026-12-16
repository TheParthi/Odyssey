long long towerWays(int layer, bool wide, int n) {
    const long long MOD = 1000000007LL;
    if (layer == n) return 1;
    long long toWide = towerWays(layer + 1, true, n);
    long long toSplit = towerWays(layer + 1, false, n);
    if (wide) return (2 * toWide + toSplit) % MOD;
    return (toWide + 4 * toSplit) % MOD;
}

int solve(int n) {
    return (int) ((towerWays(1, true, n) + towerWays(1, false, n)) % 1000000007LL);
}
