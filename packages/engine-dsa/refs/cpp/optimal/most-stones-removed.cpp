static string findKey(unordered_map<string, string>& parent, string x) {
    if (!parent.count(x)) parent[x] = x;
    string root = x;
    while (parent[root] != root) root = parent[root];
    while (parent[x] != root) {
        string next = parent[x];
        parent[x] = root;
        x = next;
    }
    return root;
}

int solve(vector<vector<int>>& stones) {
    unordered_map<string, string> parent;
    for (auto& s : stones) {
        string a = findKey(parent, "r" + to_string(s[0]));
        string b = findKey(parent, "c" + to_string(s[1]));
        if (a != b) parent[a] = b;
    }
    int groups = 0;
    for (auto& [key, p] : parent) if (key == p) groups++;
    return (int)stones.size() - groups;
}
