static int robGo(vector<int>& nums, vector<int>& colors, int i, bool tookPrev) {
    if (i == (int)nums.size()) return 0;
    int best = robGo(nums, colors, i + 1, false);
    if (!tookPrev || colors[i] != colors[i - 1]) {
        int take = nums[i] + robGo(nums, colors, i + 1, true);
        best = max(best, take);
    }
    return best;
}

int solve(vector<int>& nums, vector<int>& colors) {
    return robGo(nums, colors, 0, false);
}
