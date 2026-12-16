static const long long MOD_WMS = 1000000007LL;
static const int COINS_WMS[4] = {6, 4, 2, 1};

static long long waysWMSB(int t, int left) {
    if (t == 4) return left == 0 ? 1 : 0;
    long long total = 0;
    for (int use = 0; use * COINS_WMS[t] <= left; use++) {
        if (COINS_WMS[t] == 4 && use > 2) break;
        total = (total + waysWMSB(t + 1, left - use * COINS_WMS[t])) % MOD_WMS;
    }
    return total;
}

int solve(int n) { return (int)waysWMSB(0, n); }
