static int pickStocks(vector<int>& present, vector<int>& future, int i, int left) {
    if (i == (int)present.size()) return 0;
    int best = pickStocks(present, future, i + 1, left);
    if (present[i] <= left) best = max(best, future[i] - present[i] + pickStocks(present, future, i + 1, left - present[i]));
    return best;
}

int solve(vector<int>& present, vector<int>& future, int budget) {
    return pickStocks(present, future, 0, budget);
}
