vector<vector<string>> solve(vector<string>& strs) {
    int n = strs.size();
    vector<bool> used(n, false);
    vector<vector<string>> result;
    for (int i = 0; i < n; i++) {
        if (used[i]) {
            continue;
        }
        string key = strs[i];
        sort(key.begin(), key.end());
        vector<string> group = {strs[i]};
        used[i] = true;
        for (int j = i + 1; j < n; j++) {
            if (used[j]) {
                continue;
            }
            string other = strs[j];
            sort(other.begin(), other.end());
            if (other == key) {
                group.push_back(strs[j]);
                used[j] = true;
            }
        }
        result.push_back(group);
    }
    return result;
}
