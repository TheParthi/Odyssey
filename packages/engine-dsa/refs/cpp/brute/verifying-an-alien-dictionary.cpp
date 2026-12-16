bool solve(vector<string>& words, string& order) {
    int rank[128] = {0};
    for (int i = 0; i < 26; i++) rank[(int)order[i]] = i;
    vector<string> keys;
    for (auto& w : words) {
        string key;
        for (char c : w) key += (char)('a' + rank[(int)c]);
        keys.push_back(key);
    }
    vector<string> sorted = keys;
    sort(sorted.begin(), sorted.end());
    for (size_t i = 0; i < keys.size(); i++) if (keys[i] != sorted[i]) return false;
    return true;
}
