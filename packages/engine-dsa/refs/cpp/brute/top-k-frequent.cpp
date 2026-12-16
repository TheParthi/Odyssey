vector<int> solve(vector<int>& nums, int k) {
    unordered_map<int, int> count;
    for (int x : nums) count[x]++;
    vector<int> all;
    for (auto& [x, c] : count) all.push_back(x);
    sort(all.begin(), all.end(), [&](int p, int q) {
        if (count[p] != count[q]) return count[p] > count[q];
        return p < q;
    });
    if ((int)all.size() > k) all.resize(k);
    return all;
}
