vector<int> solve(vector<int>& nums, int k) {
    unordered_map<int, int> count;
    vector<int> ans;
    for (int i = 0; i < (int)nums.size(); i++) {
        count[nums[i]]++;
        if (i >= k) {
            int out = nums[i - k];
            if (--count[out] == 0) count.erase(out);
        }
        if (i >= k - 1) ans.push_back(count.size());
    }
    return ans;
}
