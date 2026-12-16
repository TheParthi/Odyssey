static int pickMemo(vector<int>& present, vector<int>& future, vector<vector<int>>& memo, int i, int left) {
    if (i == (int)present.size()) return 0;
    if (memo[i][left] != -1) return memo[i][left];
    int best = pickMemo(present, future, memo, i + 1, left);
    if (present[i] <= left) best = max(best, future[i] - present[i] + pickMemo(present, future, memo, i + 1, left - present[i]));
    memo[i][left] = best;
    return best;
}

int solve(vector<int>& present, vector<int>& future, int budget) {
    vector<vector<int>> memo(present.size(), vector<int>(budget + 1, -1));
    return pickMemo(present, future, memo, 0, budget);
}
