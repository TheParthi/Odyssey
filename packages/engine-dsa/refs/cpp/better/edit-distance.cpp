static int edRec(const string& a, const string& b, vector<vector<int>>& memo, int i, int j) {
    if (i == 0) return j;
    if (j == 0) return i;
    if (memo[i][j] != -1) return memo[i][j];
    if (a[i - 1] == b[j - 1]) return memo[i][j] = edRec(a, b, memo, i - 1, j - 1);
    return memo[i][j] = 1 + min({edRec(a, b, memo, i, j - 1), edRec(a, b, memo, i - 1, j), edRec(a, b, memo, i - 1, j - 1)});
}

int solve(string& start, string& target) {
    vector<vector<int>> memo(start.size() + 1, vector<int>(target.size() + 1, -1));
    return edRec(start, target, memo, start.size(), target.size());
}
