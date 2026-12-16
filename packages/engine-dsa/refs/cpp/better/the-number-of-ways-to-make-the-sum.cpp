static const long long MOD_WMS = 1000000007LL;
static const int COINS_WMS[4] = {6, 4, 2, 1};

static long long waysWMSM(int t, int left, vector<vector<long long>>& memo) {
    if (t == 4) return left == 0 ? 1 : 0;
    if (memo[t][left] != -1) return memo[t][left];
    long long total = 0;
    for (int use = 0; use * COINS_WMS[t] <= left; use++) {
        if (COINS_WMS[t] == 4 && use > 2) break;
        total = (total + waysWMSM(t + 1, left - use * COINS_WMS[t], memo)) % MOD_WMS;
    }
    return memo[t][left] = total;
}

int solve(int n) {
    vector<vector<long long>> memo(4, vector<long long>(n + 1, -1));
    return (int)waysWMSM(0, n, memo);
}
