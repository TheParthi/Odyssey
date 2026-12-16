static bool wcMatch(const string& s, const string& p, vector<vector<int>>& memo, int i, int j) {
    if (j == 0) return i == 0;
    if (memo[i][j] != -1) return memo[i][j] == 1;
    bool ok = false;
    if (p[j - 1] == '*') ok = wcMatch(s, p, memo, i, j - 1) || (i > 0 && wcMatch(s, p, memo, i - 1, j));
    else if (i > 0 && (p[j - 1] == '?' || p[j - 1] == s[i - 1])) ok = wcMatch(s, p, memo, i - 1, j - 1);
    memo[i][j] = ok ? 1 : 0;
    return ok;
}

bool solve(string& str, string& pat) {
    vector<vector<int>> memo(str.size() + 1, vector<int>(pat.size() + 1, -1));
    return wcMatch(str, pat, memo, str.size(), pat.size());
}
