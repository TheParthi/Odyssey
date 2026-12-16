vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> ans(n);
    for (int i = 0; i < n; i++) {
        int found = -1;
        for (int k = 1; k < n; k++) {
            int j = (i + k) % n;
            if (nums[j] > nums[i]) { found = nums[j]; break; }
        }
        ans[i] = found;
    }
    return ans;
}
