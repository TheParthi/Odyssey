vector<vector<string>> solve(vector<string>& strings) {
    unordered_map<string, int> where;
    vector<vector<string>> groups;
    for (const string& s : strings) {
        string key;
        for (size_t c = 1; c < s.size(); c++) { key += to_string((s[c] - s[c - 1] + 26) % 26); key += ','; }
        auto it = where.find(key);
        if (it == where.end()) { where[key] = groups.size(); groups.push_back({s}); }
        else groups[it->second].push_back(s);
    }
    return groups;
}
