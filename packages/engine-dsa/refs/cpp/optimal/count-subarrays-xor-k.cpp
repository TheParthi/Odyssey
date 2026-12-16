int solve(vector<int>& nums, int k) {
    unordered_map<int, int> seen;
    seen[0] = 1;
    int xr = 0, count = 0;
    for (int v : nums) {
        xr ^= v;
        auto it = seen.find(xr ^ k);
        if (it != seen.end()) count += it->second;
        seen[xr]++;
    }
    return count;
}
