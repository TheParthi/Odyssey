vector<string> solve(string& s) {
    vector<string> res;
    for (size_t i = 0; i + 1 < s.size(); i++) {
        string cand;
        int diff = 0;
        for (size_t j = 0; j < s.size(); j++) {
            char ch = (j == i || j == i + 1) ? '-' : s[j];
            if (ch != s[j]) diff++;
            cand += ch;
        }
        if (diff == 2) res.push_back(cand);
    }
    return res;
}
