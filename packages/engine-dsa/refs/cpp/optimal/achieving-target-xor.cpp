int solve(vector<int>& nums, int target) {
    unordered_map<int, int> most;
    most[0] = 0;
    for (int x : nums) {
        unordered_map<int, int> next = most;
        for (auto& [value, kept] : most) {
            int joined = value ^ x;
            auto it = next.find(joined);
            if (it == next.end() || it->second < kept + 1) next[joined] = kept + 1;
        }
        most = next;
    }
    if (!most.count(target)) return -1;
    return (int)nums.size() - most[target];
}
