static int knapBest(const vector<int>& wt, const vector<int>& val, int i, int w) {
    if (i < 0) return 0;
    return max(knapBest(wt, val, i - 1, w), wt[i] <= w ? val[i] + knapBest(wt, val, i - 1, w - wt[i]) : 0);
}

int solve(vector<int>& weights, vector<int>& values, int capacity) {
    return knapBest(weights, values, (int)weights.size() - 1, capacity);
}
