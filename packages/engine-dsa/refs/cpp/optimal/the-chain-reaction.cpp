int solve(vector<vector<int>>& beacons) {
    vector<vector<int>> b = beacons;
    sort(b.begin(), b.end(), [](const vector<int>& p, const vector<int>& q) { return p[0] < q[0]; });
    int n = b.size();
    vector<int> dp(n, 0);
    int best = n;
    for (int i = 0; i < n; i++) {
        int reach = b[i][0] - b[i][1];
        int lo = 0, hi = i - 1, j = -1;
        while (lo <= hi) {
            int mid = (lo + hi) >> 1;
            if (b[mid][0] < reach) { j = mid; lo = mid + 1; } else hi = mid - 1;
        }
        dp[i] = j >= 0 ? dp[j] + (i - j - 1) : i;
        best = min(best, dp[i] + (n - 1 - i));
    }
    return best;
}
