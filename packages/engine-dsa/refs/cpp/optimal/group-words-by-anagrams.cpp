vector<vector<string>> solve(vector<string>& strs) {
    unordered_map<string, int> where;
    vector<vector<string>> groups;
    for (const string& s : strs) {
        int counts[26] = {0};
        for (char ch : s) counts[ch - 'a']++;
        string key;
        for (int c = 0; c < 26; c++) if (counts[c] > 0) { key += (char)('a' + c); key += to_string(counts[c]); }
        auto it = where.find(key);
        if (it == where.end()) { where[key] = groups.size(); groups.push_back({}); groups.back().push_back(s); }
        else groups[it->second].push_back(s);
    }
    return groups;
}
