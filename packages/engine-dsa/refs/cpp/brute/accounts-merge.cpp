vector<vector<string>> solve(vector<vector<string>>& accounts) {
    vector<string> names;
    vector<set<string>> emails;
    for (auto& a : accounts) {
        names.push_back(a[0]);
        emails.push_back(set<string>(a.begin() + 1, a.end()));
    }
    bool changed = true;
    while (changed) {
        changed = false;
        for (size_t i = 0; i < emails.size(); i++) {
            for (size_t j = emails.size() - 1; j > i; j--) {
                bool shares = false;
                for (auto& e : emails[j]) if (emails[i].count(e)) { shares = true; break; }
                if (!shares) continue;
                emails[i].insert(emails[j].begin(), emails[j].end());
                emails.erase(emails.begin() + j);
                names.erase(names.begin() + j);
                changed = true;
            }
        }
    }
    vector<vector<string>> out;
    for (size_t g = 0; g < names.size(); g++) {
        vector<string> row{names[g]};
        row.insert(row.end(), emails[g].begin(), emails[g].end());
        out.push_back(row);
    }
    sort(out.begin(), out.end(), [](const vector<string>& a, const vector<string>& b) {
        if (a[0] == b[0]) return a[1] < b[1];
        return a[0] < b[0];
    });
    return out;
}
