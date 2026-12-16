int solve(vector<int>& parent, vector<int>& value) {
    int n = parent.size();
    vector<vector<int>> kids(n);
    for (int i = 1; i < n; i++) kids[parent[i]].push_back(i);
    vector<int> order{0};
    for (size_t h = 0; h < order.size(); h++) for (int y : kids[order[h]]) order.push_back(y);
    vector<long long> sum(value.begin(), value.end());
    vector<int> count(n, 1);
    for (int k = n - 1; k >= 0; k--) {
        int x = order[k];
        if (sum[x] == 0) count[x] = 0;
        if (x > 0) { sum[parent[x]] += sum[x]; count[parent[x]] += count[x]; }
    }
    return count[0];
}
