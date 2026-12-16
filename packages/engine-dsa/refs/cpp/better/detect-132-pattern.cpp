bool solve(vector<int>& nums) {
    int n = nums.size();
    int low = nums[0];
    for (int j = 1; j < n; j++) {
        for (int k = j + 1; k < n; k++)
            if (low < nums[k] && nums[k] < nums[j]) return true;
        low = min(low, nums[j]);
    }
    return false;
}
