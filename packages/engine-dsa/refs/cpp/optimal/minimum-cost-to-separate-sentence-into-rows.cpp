int solve(string& sentence, int k) {
    vector<int> lens;
    int cur = 0;
    for (char ch : sentence) {
        if (ch == ' ') {
            lens.push_back(cur);
            cur = 0;
        } else cur++;
    }
    lens.push_back(cur);
    int n = lens.size();
    const long long INF = LLONG_MAX / 4;
    vector<long long> dp(n, INF);
    for (int i = n - 1; i >= 0; i--) {
        long long len = -1;
        for (int j = i; j < n; j++) {
            len += lens[j] + 1;
            if (len > k) break;
            if (j == n - 1) dp[i] = 0;
            else dp[i] = min(dp[i], (k - len) * (k - len) + dp[j + 1]);
        }
    }
    return (int)dp[0];
}
