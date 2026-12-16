vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> found;
    for (int mask = 0; mask < (1 << (n - 1)); mask++) {
        int total = nums[0];
        for (int i = 1; i < n; i++) {
            if (((mask >> (i - 1)) & 1) == 1) {
                total -= nums[i];
            } else {
                total += nums[i];
            }
        }
        if (find(found.begin(), found.end(), total) == found.end()) {
            found.push_back(total);
        }
    }
    sort(found.begin(), found.end());
    return found;
}
