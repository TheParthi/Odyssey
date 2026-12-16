string solve(vector<vector<string>>& regions, string& region1, string& region2) {
    unordered_map<string, string> parent;
    for (auto& row : regions) for (size_t k = 1; k < row.size(); k++) parent[row[k]] = row[0];
    unordered_set<string> seen;
    string a = region1;
    while (true) {
        seen.insert(a);
        auto it = parent.find(a);
        if (it == parent.end()) break;
        a = it->second;
    }
    string b = region2;
    while (!seen.count(b)) b = parent[b];
    return b;
}
