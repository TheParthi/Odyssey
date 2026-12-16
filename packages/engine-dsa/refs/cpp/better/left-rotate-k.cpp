vector<int> solve(vector<int>& nums, int k) {
    int n = nums.size();
    if (n == 0) return nums;
    k %= n;
    vector<int> temp(nums.begin(), nums.begin() + k);
    for (int i = k; i < n; i++) nums[i - k] = nums[i];
    for (int j = 0; j < k; j++) nums[n - k + j] = temp[j];
    return nums;
}
