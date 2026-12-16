static int triBest(const vector<vector<int>>& t, vector<vector<int>>& memo, vector<vector<bool>>& done, int r, int c) {
    if (r == (int)t.size() - 1) return t[r][c];
    if (done[r][c]) return memo[r][c];
    done[r][c] = true;
    return memo[r][c] = t[r][c] + min(triBest(t, memo, done, r + 1, c), triBest(t, memo, done, r + 1, c + 1));
}

int solve(vector<vector<int>>& triangle) {
    vector<vector<int>> memo;
    vector<vector<bool>> done;
    for (auto& row : triangle) {
        memo.push_back(vector<int>(row.size(), 0));
        done.push_back(vector<bool>(row.size(), false));
    }
    return triBest(triangle, memo, done, 0, 0);
}
