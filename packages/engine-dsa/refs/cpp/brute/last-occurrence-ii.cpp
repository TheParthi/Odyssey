static int scanFrom(vector<int>& nums, int target, int i, int best) {
    if (i == (int)nums.size()) return best;
    if (nums[i] == target) best = i;
    return scanFrom(nums, target, i + 1, best);
}

int solve(vector<int>& nums, int target) {
    return scanFrom(nums, target, 0, -1);
}
