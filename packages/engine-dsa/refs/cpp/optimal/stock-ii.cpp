int solve(vector<int>& prices) {
    int free = 0, own = 0;
    for (int day = (int)prices.size() - 1; day >= 0; day--) {
        int newFree = max(free, -prices[day] + own);
        int newOwn = max(own, prices[day] + free);
        free = newFree;
        own = newOwn;
    }
    return free;
}
