static int frogKMemo(const vector<int>& h, int k, vector<int>& memo, int i) {
    if (i == 0) return 0;
    if (memo[i] != -1) return memo[i];
    int best = INT_MAX;
    for (int j = 1; j <= k && j <= i; j++) best = min(best, frogKMemo(h, k, memo, i - j) + abs(h[i] - h[i - j]));
    return memo[i] = best;
}

int solve(vector<int>& heights, int k) {
    vector<int> memo(heights.size(), -1);
    return frogKMemo(heights, k, memo, (int)heights.size() - 1);
}
