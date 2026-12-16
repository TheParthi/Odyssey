int solve(vector<int>& candies, int k) {
    int best = 0, n = candies.size();
    for (int i = 0; i + k <= n; i++) {
        unordered_set<int> kept;
        for (int j = 0; j < n; j++) if (j < i || j >= i + k) kept.insert(candies[j]);
        best = max(best, (int)kept.size());
    }
    return best;
}
