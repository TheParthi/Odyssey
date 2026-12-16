int solve(vector<int>& nums) {
    unordered_map<int, int> pairs;
    for (int x : nums) {
        for (int y : nums) pairs[x & y]++;
    }
    int count = 0;
    for (int z : nums) {
        for (auto& p : pairs) {
            if ((p.first & z) == 0) count += p.second;
        }
    }
    return count;
}
