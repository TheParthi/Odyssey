vector<int> solve(vector<int>& nums, int k) {
    unordered_map<int, int> count;
    for (int x : nums) count[x]++;
    vector<vector<int>> buckets(nums.size() + 1);
    for (auto& [x, c] : count) buckets[c].push_back(x);
    vector<int> res;
    for (int c = nums.size(); c > 0 && (int)res.size() < k; c--) {
        res.insert(res.end(), buckets[c].begin(), buckets[c].end());
    }
    sort(res.begin(), res.end(), [&](int p, int q) {
        if (count[p] != count[q]) return count[p] > count[q];
        return p < q;
    });
    return res;
}
