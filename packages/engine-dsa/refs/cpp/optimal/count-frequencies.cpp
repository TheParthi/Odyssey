vector<vector<int>> solve(vector<int>& nums) {
    unordered_map<int, int> index;
    vector<vector<int>> out;
    for (int x : nums) {
        auto it = index.find(x);
        if (it == index.end()) {
            index[x] = out.size();
            out.push_back({x, 1});
        } else {
            out[it->second][1]++;
        }
    }
    return out;
}
