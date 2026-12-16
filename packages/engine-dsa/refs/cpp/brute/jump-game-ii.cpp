const int JUMP_INF = INT_MAX / 2;

int fewest(const vector<int>& nums, int i) {
    if (i >= (int)nums.size() - 1) return 0;
    int best = JUMP_INF;
    for (int step = 1; step <= nums[i]; step++) best = min(best, 1 + fewest(nums, i + step));
    return best;
}

int solve(vector<int>& nums) {
    return fewest(nums, 0);
}
