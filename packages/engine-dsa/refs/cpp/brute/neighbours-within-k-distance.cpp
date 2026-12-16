vector<int> solve(vector<int>& nums, int k) {
    vector<int> out;
    int n = (int) nums.size();
    for (int i = 0; i < n; i++) {
        int count = 0;
        for (int j = 0; j < n; j++) {
            if (llabs((long long) nums[j] - nums[i]) <= k) {
                count++;
            }
        }
        out.push_back(count);
    }
    return out;
}
