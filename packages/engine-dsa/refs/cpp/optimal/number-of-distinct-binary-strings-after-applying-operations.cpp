int solve(string s, int k) {
    long long MOD = 1000000007LL, count = 1;
    int windows = (int)s.size() - k + 1;
    for (int w = 0; w < windows; w++) count = count * 2 % MOD;
    return (int)count;
}
