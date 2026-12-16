static int stockBest(const vector<int>& prices, int fee, vector<vector<int>>& memo, int day, int own) {
    if (day >= (int)prices.size()) return 0;
    if (memo[day][own] != -1) return memo[day][own];
    int skip = stockBest(prices, fee, memo, day + 1, own);
    int act = own == 1 ? prices[day] - fee + stockBest(prices, fee, memo, day + 1, 0) : -prices[day] + stockBest(prices, fee, memo, day + 1, 1);
    return memo[day][own] = max(skip, act);
}

int solve(vector<int>& prices, int fee) {
    vector<vector<int>> memo(prices.size(), vector<int>(2, -1));
    return stockBest(prices, fee, memo, 0, 0);
}
