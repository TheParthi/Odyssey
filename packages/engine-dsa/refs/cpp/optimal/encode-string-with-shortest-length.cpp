static bool encBetter(const string& c, const string& best) {
    return c.size() < best.size() || (c.size() == best.size() && c < best);
}

string solve(string s) {
    int n = s.size();
    if (n == 0) return "";
    vector<vector<string>> dp(n, vector<string>(n));
    for (int len = 1; len <= n; len++)
        for (int i = 0; i + len <= n; i++) {
            int j = i + len - 1;
            string t = s.substr(i, len), best = t;
            for (int k = i; k < j; k++) { string c = dp[i][k] + dp[k + 1][j]; if (encBetter(c, best)) best = c; }
            for (int p = 1; p * 2 <= len; p++) {
                if (len % p != 0) continue;
                bool rep = true;
                for (int q = p; q < len && rep; q++) if (t[q] != t[q - p]) rep = false;
                if (rep) {
                    string c = to_string(len / p) + "[" + dp[i][i + p - 1] + "]";
                    if ((int)c.size() < len && encBetter(c, best)) best = c;
                }
            }
            dp[i][j] = best;
        }
    return dp[0][n - 1];
}
