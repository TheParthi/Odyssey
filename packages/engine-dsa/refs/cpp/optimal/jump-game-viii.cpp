int solve(vector<int>& nums, vector<int>& costs) {
    int n = nums.size();
    vector<int> up(n, -1), down(n, -1), tall, low;
    for (int i = n - 1; i >= 0; i--) {
        while (!tall.empty() && nums[tall.back()] < nums[i]) tall.pop_back();
        if (!tall.empty()) up[i] = tall.back();
        tall.push_back(i);
        while (!low.empty() && nums[low.back()] >= nums[i]) low.pop_back();
        if (!low.empty()) down[i] = low.back();
        low.push_back(i);
    }
    vector<long long> best(n, LLONG_MAX / 4);
    best[0] = 0;
    for (int i = 0; i < n; i++) {
        if (up[i] != -1) best[up[i]] = min(best[up[i]], best[i] + costs[up[i]]);
        if (down[i] != -1) best[down[i]] = min(best[down[i]], best[i] + costs[down[i]]);
    }
    return (int)best[n - 1];
}
