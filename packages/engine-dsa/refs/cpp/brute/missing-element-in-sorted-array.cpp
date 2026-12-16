int solve(vector<int>& nums, int k) {
    set<int> present(nums.begin(), nums.end());
    int missing = 0, x = nums[0];
    while (missing < k) {
        x++;
        if (!present.count(x)) missing++;
    }
    return x;
}
