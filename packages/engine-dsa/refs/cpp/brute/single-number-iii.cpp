vector<int> solve(vector<int>& nums) {
    unordered_map<int, int> count;
    for (int v : nums) count[v]++;
    vector<int> out;
    for (auto& [v, c] : count) if (c == 1) out.push_back(v);
    sort(out.begin(), out.end());
    return out;
}
