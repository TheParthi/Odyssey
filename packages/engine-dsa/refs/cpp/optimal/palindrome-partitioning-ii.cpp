static bool isPal(const string& s, int a, int b) {
    while (a < b) {
        if (s[a++] != s[b--]) return false;
    }
    return true;
}

int solve(string& s) {
    int n = s.size();
    vector<int> dp(n + 1, 0);
    for (int i = n - 1; i >= 0; i--) {
        int best = INT_MAX;
        for (int j = i; j < n; j++) {
            if (isPal(s, i, j)) best = min(best, 1 + dp[j + 1]);
        }
        dp[i] = best;
    }
    return dp[0] - 1;
}
