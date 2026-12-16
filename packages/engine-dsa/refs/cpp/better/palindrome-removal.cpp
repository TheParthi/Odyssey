static int fPRM(vector<int>& a, int i, int j, vector<vector<int>>& memo) {
    if (i > j) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    int best = 1 + fPRM(a, i + 1, j, memo);
    if (i + 1 <= j && a[i] == a[i + 1]) best = min(best, 1 + fPRM(a, i + 2, j, memo));
    for (int k = i + 2; k <= j; k++) if (a[i] == a[k]) best = min(best, fPRM(a, i + 1, k - 1, memo) + fPRM(a, k + 1, j, memo));
    return memo[i][j] = best;
}

int solve(vector<int>& arr) {
    int n = arr.size();
    vector<vector<int>> memo(n, vector<int>(n, -1));
    return fPRM(arr, 0, n - 1, memo);
}
