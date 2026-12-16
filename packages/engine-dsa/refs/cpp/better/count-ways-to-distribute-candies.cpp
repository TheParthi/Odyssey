static long long countCWM(int i, int j, vector<vector<long long>>& memo) {
    const long long MOD = 1000000007LL;
    if (i == 0) return j == 0 ? 1 : 0;
    if (j == 0 || j > i) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    return memo[i][j] = (countCWM(i - 1, j, memo) * j + countCWM(i - 1, j - 1, memo)) % MOD;
}

int solve(int n, int k) {
    vector<vector<long long>> memo(n + 1, vector<long long>(k + 1, -1));
    return (int)countCWM(n, k, memo);
}
