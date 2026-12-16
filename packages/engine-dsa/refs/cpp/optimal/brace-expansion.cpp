static void beWalk(vector<vector<string>>& groups, size_t g, const string& path, vector<string>& out) {
    if (g == groups.size()) { out.push_back(path); return; }
    for (auto& c : groups[g]) beWalk(groups, g + 1, path + c, out);
}

vector<string> solve(string& s) {
    vector<vector<string>> groups;
    size_t i = 0;
    while (i < s.size()) {
        if (s[i] == '{') {
            size_t close = s.find('}', i);
            vector<string> opts;
            string cur;
            for (size_t p = i + 1; p < close; p++) {
                if (s[p] == ',') { opts.push_back(cur); cur.clear(); }
                else cur.push_back(s[p]);
            }
            opts.push_back(cur);
            sort(opts.begin(), opts.end());
            groups.push_back(opts);
            i = close + 1;
        } else {
            groups.push_back({string(1, s[i])});
            i++;
        }
    }
    vector<string> out;
    beWalk(groups, 0, "", out);
    return out;
}
