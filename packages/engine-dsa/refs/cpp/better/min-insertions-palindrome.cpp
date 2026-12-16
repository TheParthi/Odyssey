static int minIns(const string& s, vector<vector<int>>& memo, int i, int j) {
    if (i >= j) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    if (s[i] == s[j]) return memo[i][j] = minIns(s, memo, i + 1, j - 1);
    return memo[i][j] = 1 + min(minIns(s, memo, i + 1, j), minIns(s, memo, i, j - 1));
}

int solve(string& s) {
    int n = s.size();
    vector<vector<int>> memo(n, vector<int>(n, -1));
    return minIns(s, memo, 0, n - 1);
}
