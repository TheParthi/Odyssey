static void go(vector<int>& nums, int l, int r) {
    if (l >= r) return;
    swap(nums[l], nums[r]);
    go(nums, l + 1, r - 1);
}

vector<int> solve(vector<int>& nums) {
    go(nums, 0, (int)nums.size() - 1);
    return nums;
}
