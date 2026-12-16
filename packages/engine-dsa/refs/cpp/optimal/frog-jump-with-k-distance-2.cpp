int solve(vector<int>& heights, int k) {
    int n = heights.size();
    vector<int> best(n, 0);
    for (int i = 1; i < n; i++) {
        int low = INT_MAX;
        for (int j = max(0, i - k); j < i; j++) low = min(low, max(best[j], abs(heights[i] - heights[j])));
        best[i] = low;
    }
    return best[n - 1];
}
