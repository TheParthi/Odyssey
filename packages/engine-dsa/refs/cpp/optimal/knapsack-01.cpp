int solve(vector<int>& weights, vector<int>& values, int capacity) {
    vector<int> best(capacity + 1, 0);
    for (size_t i = 0; i < weights.size(); i++) {
        for (int w = capacity; w >= weights[i]; w--) best[w] = max(best[w], values[i] + best[w - weights[i]]);
    }
    return best[capacity];
}
