static int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

vector<vector<string>> solve(vector<vector<string>>& accounts) {
    int n = accounts.size();
    vector<int> parent(n);
    iota(parent.begin(), parent.end(), 0);
    unordered_map<string, int> owner;
    vector<string> emailOrder;
    for (int i = 0; i < n; i++) {
        for (size_t j = 1; j < accounts[i].size(); j++) {
            const string& email = accounts[i][j];
            auto it = owner.find(email);
            if (it == owner.end()) {
                owner[email] = i;
                emailOrder.push_back(email);
            } else {
                parent[findRoot(parent, i)] = findRoot(parent, it->second);
            }
        }
    }
    map<int, vector<string>> groups;
    for (auto& email : emailOrder) groups[findRoot(parent, owner[email])].push_back(email);
    vector<vector<string>> out;
    for (auto& [root, emails] : groups) {
        sort(emails.begin(), emails.end());
        vector<string> row = {accounts[root][0]};
        row.insert(row.end(), emails.begin(), emails.end());
        out.push_back(row);
    }
    sort(out.begin(), out.end(), [](const vector<string>& a, const vector<string>& b) {
        return a[0] == b[0] ? a[1] < b[1] : a[0] < b[0];
    });
    return out;
}
