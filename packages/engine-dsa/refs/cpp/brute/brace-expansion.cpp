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
            groups.push_back(opts);
            i = close + 1;
        } else { groups.push_back({string(1, s[i])}); i++; }
    }
    vector<string> words = {""};
    for (auto& options : groups) {
        vector<string> next;
        for (auto& w : words) for (auto& c : options) next.push_back(w + c);
        words = next;
    }
    sort(words.begin(), words.end());
    return words;
}
