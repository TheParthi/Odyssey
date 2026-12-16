static int bbBest(const vector<int>& a, vector<vector<int>>& memo, int i, int j) {
    if (i > j) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    int most = 0;
    for (int k = i; k <= j; k++) most = max(most, a[i - 1] * a[k] * a[j + 1] + bbBest(a, memo, i, k - 1) + bbBest(a, memo, k + 1, j));
    return memo[i][j] = most;
}

int solve(vector<int>& nums) {
    vector<int> a;
    a.push_back(1);
    for (int x : nums) a.push_back(x);
    a.push_back(1);
    vector<vector<int>> memo(a.size(), vector<int>(a.size(), -1));
    return bbBest(a, memo, 1, nums.size());
}
