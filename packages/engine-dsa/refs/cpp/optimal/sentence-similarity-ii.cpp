static string findRoot(unordered_map<string, string>& parent, string x) {
    while (parent.count(x)) x = parent[x];
    return x;
}

bool solve(vector<string>& sentence1, vector<string>& sentence2, vector<vector<string>>& similarPairs) {
    if (sentence1.size() != sentence2.size()) return false;
    unordered_map<string, string> parent;
    unordered_map<string, int> size;
    auto sz = [&](const string& s) { auto it = size.find(s); return it == size.end() ? 1 : it->second; };
    for (auto& p : similarPairs) {
        string rx = findRoot(parent, p[0]), ry = findRoot(parent, p[1]);
        if (rx == ry) continue;
        if (sz(rx) < sz(ry)) swap(rx, ry);
        parent[ry] = rx;
        size[rx] = sz(rx) + sz(ry);
    }
    for (size_t i = 0; i < sentence1.size(); i++)
        if (findRoot(parent, sentence1[i]) != findRoot(parent, sentence2[i])) return false;
    return true;
}
