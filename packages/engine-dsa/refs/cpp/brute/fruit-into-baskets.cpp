int solve(vector<int>& fruits) {
    int best = 0, n = fruits.size();
    for (int i = 0; i < n; i++) {
        unordered_set<int> kinds;
        for (int j = i; j < n; j++) {
            kinds.insert(fruits[j]);
            if (kinds.size() > 2) break;
            best = max(best, j - i + 1);
        }
    }
    return best;
}
