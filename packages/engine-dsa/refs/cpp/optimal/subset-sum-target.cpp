bool solve(vector<int>& nums, int target) {
    vector<bool> can(target + 1, false);
    can[0] = true;
    for (int x : nums) {
        for (int t = target; t >= x; t--) can[t] = can[t] || can[t - x];
    }
    return can[target];
}
