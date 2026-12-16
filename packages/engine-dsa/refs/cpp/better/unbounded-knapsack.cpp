static int dpF(const vector<int>& wt, const vector<int>& val, vector<vector<int>>& memo, int i, int rem) {
    if (i == 0) return (rem / wt[0]) * val[0];
    if (memo[i][rem] != -1) return memo[i][rem];
    int r = dpF(wt, val, memo, i - 1, rem);
    if (wt[i] <= rem) r = max(r, val[i] + dpF(wt, val, memo, i, rem - wt[i]));
    return memo[i][rem] = r;
}

int solve(vector<int>& wt, vector<int>& val, int W) {
    int cap = W;
    vector<vector<int>> memo(wt.size(), vector<int>(cap + 1, -1));
    return (int)dpF(wt, val, memo, (int)wt.size() - 1, cap);
}
