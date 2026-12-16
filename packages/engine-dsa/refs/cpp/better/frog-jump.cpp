static int frogMemo(const vector<int>& h, vector<int>& memo, int i) {
    if (i == 0) return 0;
    if (memo[i] != -1) return memo[i];
    int best = frogMemo(h, memo, i - 1) + abs(h[i] - h[i - 1]);
    if (i > 1) best = min(best, frogMemo(h, memo, i - 2) + abs(h[i] - h[i - 2]));
    return memo[i] = best;
}

int solve(vector<int>& heights) {
    vector<int> memo(heights.size(), -1);
    return frogMemo(heights, memo, (int)heights.size() - 1);
}
