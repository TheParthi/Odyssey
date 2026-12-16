static int knapBest(const vector<int>& wt, const vector<int>& val, vector<vector<int>>& memo, int i, int w) {
    if (i < 0) return 0;
    if (memo[i][w] != -1) return memo[i][w];
    return memo[i][w] = max(knapBest(wt, val, memo, i - 1, w), wt[i] <= w ? val[i] + knapBest(wt, val, memo, i - 1, w - wt[i]) : 0);
}

int solve(vector<int>& weights, vector<int>& values, int capacity) {
    vector<vector<int>> memo(weights.size(), vector<int>(capacity + 1, -1));
    return knapBest(weights, values, memo, (int)weights.size() - 1, capacity);
}
