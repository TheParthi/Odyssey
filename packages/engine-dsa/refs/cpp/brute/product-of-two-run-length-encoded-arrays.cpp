vector<vector<int>> solve(vector<vector<int>>& encoded1, vector<vector<int>>& encoded2) {
    vector<int> a, b;
    for (auto& e : encoded1) for (int t = 0; t < e[1]; t++) a.push_back(e[0]);
    for (auto& e : encoded2) for (int t = 0; t < e[1]; t++) b.push_back(e[0]);
    vector<vector<int>> ans;
    for (size_t pos = 0; pos < a.size(); pos++) {
        int p = a[pos] * b[pos];
        if (!ans.empty() && ans.back()[0] == p) ans.back()[1]++;
        else ans.push_back({p, 1});
    }
    return ans;
}
