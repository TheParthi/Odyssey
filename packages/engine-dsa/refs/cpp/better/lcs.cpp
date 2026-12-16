int lcsMemo(const string& a, const string& b, int i, int j, vector<vector<int>>& memo) {
    if (i == 0 || j == 0) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    return memo[i][j] = a[i - 1] == b[j - 1] ? 1 + lcsMemo(a, b, i - 1, j - 1, memo)
                                             : max(lcsMemo(a, b, i - 1, j, memo), lcsMemo(a, b, i, j - 1, memo));
}

int solve(string& a, string& b) {
    vector<vector<int>> memo(a.size() + 1, vector<int>(b.size() + 1, -1));
    return lcsMemo(a, b, a.size(), b.size(), memo);
}
