vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> ans(n, -1);
    for (int s = 0; s < n; s++) {
        int low = nums[s];
        for (int e = s; e < n; e++) {
            if (nums[e] < low) low = nums[e];
            if (low > ans[e - s]) ans[e - s] = low;
        }
    }
    return ans;
}
