int describeWays(int i, int prev, int n, int m, const vector<int>& arr) {
    const int MOD = 1000000007;
    if (i == n) return 1;
    int total = 0;
    for (int v = 1; v <= m; v++) {
        if (arr[i] != 0 && v != arr[i]) continue;
        if (i > 0 && abs(v - prev) > 1) continue;
        total = (total + describeWays(i + 1, v, n, m, arr)) % MOD;
    }
    return total;
}

int solve(int n, int m, vector<int>& arr) {
    return describeWays(0, 0, n, m, arr);
}
