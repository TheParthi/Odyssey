string shorten(const string& w, int p) {
    string s = w.substr(0, p) + to_string((int)w.size() - p - 1) + w.back();
    return s.size() < w.size() ? s : w;
}

vector<string> solve(vector<string>& words) {
    int n = words.size();
    vector<int> pre(n, 1);
    vector<string> abbr(n);
    for (int i = 0; i < n; i++) abbr[i] = shorten(words[i], 1);
    for (int i = 0; i < n; i++) {
        while (true) {
            vector<int> same;
            for (int j = i + 1; j < n; j++) if (abbr[j] == abbr[i]) same.push_back(j);
            if (same.empty()) break;
            same.push_back(i);
            for (int k : same) { pre[k]++; abbr[k] = shorten(words[k], pre[k]); }
        }
    }
    return abbr;
}
