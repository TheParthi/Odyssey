int solve(string& s) {
    int n = s.size();
    vector<vector<char>> pal(n + 1, vector<char>(n + 1, 1)), almost(n + 1, vector<char>(n + 1, 1));
    int best = 0;
    for (int len = 2; len <= n; len++) {
        for (int i = 0; i + len <= n; i++) {
            int j = i + len - 1;
            bool same = s[i] == s[j];
            pal[i][j] = same && pal[i + 1][j - 1];
            almost[i][j] = (same && almost[i + 1][j - 1]) || pal[i + 1][j] || pal[i][j - 1];
            if (almost[i][j]) best = len;
        }
    }
    return best;
}
