vector<int> solve(vector<int>& nums, int k) {
    int best = 0;
    for (int i = 1; i <= (int)nums.size() - k; i++) if (nums[i] > nums[best]) best = i;
    return vector<int>(nums.begin() + best, nums.begin() + best + k);
}
