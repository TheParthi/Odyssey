vector<vector<string>> solve(vector<string>& strs) {
    unordered_map<string, int> where;
    vector<vector<string>> result;
    for (const string& s : strs) {
        string key = s;
        sort(key.begin(), key.end());
        auto it = where.find(key);
        if (it == where.end()) {
            where[key] = result.size();
            result.push_back({s});
        } else {
            result[it->second].push_back(s);
        }
    }
    return result;
}
