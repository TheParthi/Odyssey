vector<vector<int>> solve(vector<int>& nums) {
    vector<vector<int>> out = {{}};
    for (int v : nums) {
        vector<vector<int>> grown;
        for (auto& s : out) {
            vector<int> t = s;
            t.push_back(v);
            grown.push_back(t);
        }
        out.insert(out.end(), grown.begin(), grown.end());
    }
    return out;
}
