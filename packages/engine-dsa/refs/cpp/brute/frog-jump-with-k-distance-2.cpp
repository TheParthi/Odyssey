int worstK(const vector<int>& heights, int k, int i) {
    if (i == 0) return 0;
    int best = INT_MAX;
    for (int j = max(0, i - k); j < i; j++) {
        int cost = max(worstK(heights, k, j), abs(heights[i] - heights[j]));
        best = min(best, cost);
    }
    return best;
}

int solve(vector<int>& heights, int k) {
    return worstK(heights, k, (int) heights.size() - 1);
}
