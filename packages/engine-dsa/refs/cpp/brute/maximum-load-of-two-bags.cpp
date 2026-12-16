int bestLoad(const vector<int>& weights, size_t i, int r1, int r2) {
    if (i == weights.size()) return 0;
    int res = bestLoad(weights, i + 1, r1, r2);
    if (weights[i] <= r1) res = max(res, weights[i] + bestLoad(weights, i + 1, r1 - weights[i], r2));
    if (weights[i] <= r2) res = max(res, weights[i] + bestLoad(weights, i + 1, r1, r2 - weights[i]));
    return res;
}

int solve(vector<int>& weights, int w1, int w2) {
    return bestLoad(weights, 0, w1, w2);
}
