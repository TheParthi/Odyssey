void placeRider(size_t i, int x, const vector<int>& weights, vector<long long>& loads, int& best) {
    if (i == weights.size()) {
        best = min(best, (int) loads.size());
        return;
    }
    for (size_t r = 0; r < loads.size(); r++) {
        if (loads[r] + weights[i] <= x) {
            loads[r] += weights[i];
            placeRider(i + 1, x, weights, loads, best);
            loads[r] -= weights[i];
        }
    }
    loads.push_back(weights[i]);
    placeRider(i + 1, x, weights, loads, best);
    loads.pop_back();
}

int solve(int x, vector<int>& weights) {
    vector<long long> loads;
    int best = weights.size();
    placeRider(0, x, weights, loads, best);
    return best;
}
