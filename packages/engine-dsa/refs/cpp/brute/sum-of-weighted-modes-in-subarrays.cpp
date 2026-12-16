long long solve(vector<int>& nums, int k) {
    long long total = 0;
    for (int s = 0; s + k <= (int)nums.size(); s++) {
        unordered_map<int, int> count;
        for (int i = s; i < s + k; i++) count[nums[i]]++;
        int mode = 0, freq = 0;
        for (auto& [v, f] : count) {
            if (f > freq || (f == freq && v < mode)) {
                mode = v;
                freq = f;
            }
        }
        total += (long long)mode * freq;
    }
    return total;
}
