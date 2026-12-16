static bool oneApartW2(const string& a, const string& b) {
    int diff = 0;
    for (size_t i = 0; i < a.size(); i++) {
        if (i >= b.size() || a[i] != b[i]) diff++;
    }
    return diff == 1;
}

static string joinSp(const vector<string>& v) {
    string s;
    for (size_t i = 0; i < v.size(); i++) {
        if (i) s += ' ';
        s += v[i];
    }
    return s;
}

vector<vector<string>> solve(string& startWord, string& targetWord, vector<string>& wordList) {
    unordered_set<string> used{startWord};
    vector<vector<string>> layer{{startWord}};
    vector<vector<string>> found;
    while (!layer.empty() && found.empty()) {
        vector<vector<string>> nextLayer;
        vector<string> usedNow;
        for (auto& path : layer) {
            const string& last = path.back();
            for (auto& other : wordList) {
                if (used.count(other) || !oneApartW2(last, other)) continue;
                vector<string> longer(path);
                longer.push_back(other);
                if (other == targetWord) found.push_back(longer);
                nextLayer.push_back(longer);
                usedNow.push_back(other);
            }
        }
        for (auto& w : usedNow) used.insert(w);
        layer = nextLayer;
    }
    sort(found.begin(), found.end(), [](const vector<string>& a, const vector<string>& b) { return joinSp(a) < joinSp(b); });
    return found;
}
