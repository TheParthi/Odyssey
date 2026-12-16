int solve(vector<int>& prices) {
    long long best = 0;
    int n = prices.size();
    for (int i = 0; i < n; i++) {
        int last = i;
        long long score = prices[i];
        for (int j = i + 1; j < n; j++) {
            if ((long long)prices[j] - prices[last] == j - last) {
                score += prices[j];
                last = j;
            }
        }
        best = max(best, score);
    }
    return (int)best;
}
