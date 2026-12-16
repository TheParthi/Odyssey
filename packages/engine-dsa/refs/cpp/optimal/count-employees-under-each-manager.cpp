vector<int> solve(int n, vector<int>& manager) {
    vector<vector<int>> kids(n + 1);
    for (int v = 2; v <= n; v++) kids[manager[v - 2]].push_back(v);
    vector<int> order = {1};
    for (size_t k = 0; k < order.size(); k++) for (int c : kids[order[k]]) order.push_back(c);
    vector<int> sub(n + 1, 0);
    for (int k = (int)order.size() - 1; k > 0; k--) {
        int v = order[k];
        sub[manager[v - 2]] += sub[v] + 1;
    }
    return vector<int>(sub.begin() + 1, sub.end());
}
