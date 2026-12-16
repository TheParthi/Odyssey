int solve(vector<int>& heights) {
    long long best = 0;
    for (size_t i = 0; i < heights.size(); i++) {
        long long low = heights[i];
        for (size_t j = i; j < heights.size(); j++) {
            low = min(low, (long long)heights[j]);
            best = max(best, low * (long long)(j - i + 1));
        }
    }
    return (int)best;
}
