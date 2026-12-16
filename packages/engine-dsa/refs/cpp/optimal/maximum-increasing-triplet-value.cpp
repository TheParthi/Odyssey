int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> right = nums;
    for (int k = n - 2; k >= 0; k--) right[k] = max(right[k], right[k + 1]);
    set<int> left;
    int best = 0;
    for (int j = 0; j < n - 1; j++) {
        auto it = left.lower_bound(nums[j]);
        if (it != left.begin() && right[j + 1] > nums[j]) {
            --it;
            best = max(best, *it - nums[j] + right[j + 1]);
        }
        left.insert(nums[j]);
    }
    return best;
}
