vector<int> solve(vector<int>& nums) {
    vector<int> out;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        int count = 0;
        for (int j = 0; j < n; j++) {
            if (nums[j] == nums[i]) {
                count++;
            }
        }
        if (count > 1 && find(out.begin(), out.end(), nums[i]) == out.end()) {
            out.push_back(nums[i]);
        }
    }
    return out;
}
