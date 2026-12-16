int solve(vector<int>& prices) {
    unordered_map<int, long long> sumByKey;
    long long best = 0;
    for (int i = 0; i < (int)prices.size(); i++) {
        long long total = (sumByKey[prices[i] - i] += prices[i]);
        best = max(best, total);
    }
    return (int)best;
}
