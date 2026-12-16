int solve(vector<int>& prices, int k) {
    vector<vector<int>> after(2, vector<int>(k + 1, 0));
    for (int day = (int)prices.size() - 1; day >= 0; day--) {
        vector<vector<int>> cur(2, vector<int>(k + 1, 0));
        for (int left = 1; left <= k; left++) {
            cur[0][left] = max(after[0][left], -prices[day] + after[1][left]);
            cur[1][left] = max(after[1][left], prices[day] + after[0][left - 1]);
        }
        after = cur;
    }
    return after[0][k];
}
