vector<vector<string>> solve(vector<string>& strings) {
    int n = strings.size();
    vector<bool> used(n, false);
    vector<vector<string>> groups;
    for (int i = 0; i < n; i++) {
        if (used[i]) {
            continue;
        }
        vector<string> group = {strings[i]};
        used[i] = true;
        const string& a = strings[i];
        for (int j = i + 1; j < n; j++) {
            const string& b = strings[j];
            if (used[j] || b.size() != a.size()) {
                continue;
            }
            int shift = (b[0] - a[0] + 26) % 26;
            bool match = true;
            for (size_t c = 1; c < a.size(); c++) {
                if ((a[c] - 'a' + shift) % 26 != b[c] - 'a') {
                    match = false;
                    break;
                }
            }
            if (match) {
                group.push_back(b);
                used[j] = true;
            }
        }
        groups.push_back(group);
    }
    return groups;
}
