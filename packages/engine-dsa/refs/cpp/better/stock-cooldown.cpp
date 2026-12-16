static int stockBest(const vector<int>& prices, vector<vector<int>>& memo, int day, int own) {
    if (day >= (int)prices.size()) return 0;
    if (memo[day][own] != -1) return memo[day][own];
    int skip = stockBest(prices, memo, day + 1, own);
    int act = own == 1 ? prices[day] + stockBest(prices, memo, day + 2, 0) : -prices[day] + stockBest(prices, memo, day + 1, 1);
    return memo[day][own] = max(skip, act);
}

int solve(vector<int>& prices) {
    vector<vector<int>> memo(prices.size(), vector<int>(2, -1));
    return stockBest(prices, memo, 0, 0);
}
