vector<int> solve(vector<int>& nums) {
    vector<int> sorted = nums;
    sort(sorted.begin(), sorted.end());
    unordered_map<int, int> rank;
    for (int x : sorted) {
        if (!rank.count(x)) {
            int r = rank.size() + 1;
            rank[x] = r;
        }
    }
    vector<int> out;
    for (int x : nums) out.push_back(rank[x]);
    return out;
}
