int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> cost(n, 0);
    for (int i = 1; i < n - 1; i++) {
        cost[i] = max(0, max(nums[i - 1], nums[i + 1]) + 1 - nums[i]);
    }
    int bestCount = -1, bestCost = 0;
    function<void(int, int, int)> go = [&](int i, int count, int spent) {
        if (i >= n - 1) {
            if (count > bestCount || (count == bestCount && spent < bestCost)) {
                bestCount = count;
                bestCost = spent;
            }
            return;
        }
        go(i + 1, count, spent);
        go(i + 2, count + 1, spent + cost[i]);
    };
    go(1, 0, 0);
    return bestCost;
}
