static int frogCost(const vector<int>& h, int i) {
    if (i == 0) return 0;
    int best = frogCost(h, i - 1) + abs(h[i] - h[i - 1]);
    if (i > 1) best = min(best, frogCost(h, i - 2) + abs(h[i] - h[i - 2]));
    return best;
}

int solve(vector<int>& heights) {
    return frogCost(heights, (int)heights.size() - 1);
}
