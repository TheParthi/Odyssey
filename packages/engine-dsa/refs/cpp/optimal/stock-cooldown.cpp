int solve(vector<int>& prices) {
    int free1 = 0, free2 = 0, own1 = 0;
    for (int day = (int)prices.size() - 1; day >= 0; day--) {
        int fr = max(free1, -prices[day] + own1);
        int own = max(own1, prices[day] + free2);
        free2 = free1;
        free1 = fr;
        own1 = own;
    }
    return free1;
}
