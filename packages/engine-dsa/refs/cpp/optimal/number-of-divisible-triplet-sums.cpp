int solve(vector<int>& nums, int d) {
    unordered_map<int, int> cnt;
    int count = 0;
    int n = nums.size();
    for (int j = 0; j < n; j++) {
        for (int k = j + 1; k < n; k++) {
            int need = (d - (nums[j] + nums[k]) % d) % d;
            auto it = cnt.find(need);
            if (it != cnt.end()) count += it->second;
        }
        cnt[nums[j] % d]++;
    }
    return count;
}
