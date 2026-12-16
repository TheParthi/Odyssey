static int frogK(const vector<int>& h, int k, int i) {
    if (i == 0) return 0;
    int best = INT_MAX;
    for (int j = 1; j <= k && j <= i; j++) best = min(best, frogK(h, k, i - j) + abs(h[i] - h[i - j]));
    return best;
}

int solve(vector<int>& heights, int k) {
    return frogK(heights, k, (int)heights.size() - 1);
}
