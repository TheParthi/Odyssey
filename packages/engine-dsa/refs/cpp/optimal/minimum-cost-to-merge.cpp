int solve(vector<vector<int>>& lists) {
    int k = lists.size();
    int full = (1 << k) - 1;
    vector<long long> size(full + 1, 0), mid(full + 1, 0), dp(full + 1, LLONG_MAX);
    for (int s = 1; s <= full; s++) {
        vector<int> all;
        for (int i = 0; i < k; i++) if ((s >> i) & 1) all.insert(all.end(), lists[i].begin(), lists[i].end());
        sort(all.begin(), all.end());
        size[s] = all.size();
        mid[s] = all[(all.size() - 1) >> 1];
        if ((s & (s - 1)) == 0) { dp[s] = 0; continue; }
        for (int a = (s - 1) & s; a > 0; a = (a - 1) & s) {
            int b = s ^ a;
            if (a < b) continue;
            dp[s] = min(dp[s], dp[a] + dp[b] + size[s] + llabs(mid[a] - mid[b]));
        }
    }
    return (int)dp[full];
}
