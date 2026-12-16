string solve(vector<string>& words, string& s) {
    int n = s.size();
    vector<bool> bold(n, false);
    for (int i = 0; i < n; i++)
        for (auto& w : words)
            if (s.compare(i, w.size(), w) == 0 && i + (int)w.size() <= n)
                for (int j = i; j < i + (int)w.size(); j++) bold[j] = true;
    string out;
    for (int i = 0; i < n; i++) {
        if (bold[i] && (i == 0 || !bold[i - 1])) out += "<b>";
        out += s[i];
        if (bold[i] && (i == n - 1 || !bold[i + 1])) out += "</b>";
    }
    return out;
}
