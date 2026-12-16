int solve(vector<int>& nums, int k) {
    vector<int> sums;
    int n = (int) nums.size();
    for (int i = 0; i < n; i++) {
        int run = 0;
        for (int j = i; j < n; j++) {
            run += nums[j];
            sums.push_back(run);
        }
    }
    sort(sums.begin(), sums.end());
    return sums[k - 1];
}
