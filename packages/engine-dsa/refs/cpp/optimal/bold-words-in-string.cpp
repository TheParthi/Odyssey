string solve(vector<string>& words, string& s) {
    vector<map<char, int>> kids(1);
    vector<bool> isEnd(1, false);
    for (auto& w : words) {
        int node = 0;
        for (char c : w) {
            auto it = kids[node].find(c);
            int nx;
            if (it == kids[node].end()) { nx = kids.size(); kids[node][c] = nx; kids.push_back({}); isEnd.push_back(false); }
            else nx = it->second;
            node = nx;
        }
        isEnd[node] = true;
    }
    int n = s.size(), reach = 0;
    vector<bool> bold(n, false);
    for (int i = 0; i < n; i++) {
        int node = 0;
        for (int j = i; j < n; j++) {
            auto it = kids[node].find(s[j]);
            if (it == kids[node].end()) break;
            node = it->second;
            if (isEnd[node] && j + 1 > reach) reach = j + 1;
        }
        if (i < reach) bold[i] = true;
    }
    string out;
    for (int i = 0; i < n; i++) {
        if (bold[i] && (i == 0 || !bold[i - 1])) out += "<b>";
        out += s[i];
        if (bold[i] && (i == n - 1 || !bold[i + 1])) out += "</b>";
    }
    return out;
}
