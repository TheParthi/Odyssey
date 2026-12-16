int solve(vector<string>& stickers, string& target) {
    int t = target.size();
    int full = (1 << t) - 1;
    vector<int> dp(full + 1, -1);
    dp[0] = 0;
    for (int mask = 0; mask < full; mask++) {
        if (dp[mask] == -1) continue;
        for (const string& st : stickers) {
            int cur = mask;
            for (char ch : st) {
                for (int i = 0; i < t; i++) {
                    if (target[i] == ch && ((cur >> i) & 1) == 0) { cur |= 1 << i; break; }
                }
            }
            if (dp[cur] == -1 || dp[mask] + 1 < dp[cur]) dp[cur] = dp[mask] + 1;
        }
    }
    return dp[full];
}
