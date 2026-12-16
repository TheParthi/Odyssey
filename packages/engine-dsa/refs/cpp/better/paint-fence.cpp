static long long fenceWays(int i, int k, vector<long long>& memo) {
    if (i == 1) return k;
    if (i == 2) return (long long)k * k;
    if (memo[i] != -1) return memo[i];
    memo[i] = (long long)(k - 1) * (fenceWays(i - 1, k, memo) + fenceWays(i - 2, k, memo));
    return memo[i];
}

int solve(int n, int k) {
    vector<long long> memo(n + 1, -1);
    return (int)fenceWays(n, k, memo);
}
