vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> ans;
    for (int i = 0; i < n; i++) {
        int l = i;
        while (l > 0 && nums[l - 1] < nums[i]) l--;
        int r = i;
        while (r < n - 1 && nums[r + 1] < nums[i]) r++;
        ans.push_back(r - l + 1);
    }
    return ans;
}
