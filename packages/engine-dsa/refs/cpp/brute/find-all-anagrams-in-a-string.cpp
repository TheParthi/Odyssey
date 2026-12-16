vector<int> solve(string& s, string& p) {
    string target = p;
    sort(target.begin(), target.end());
    vector<int> res;
    for (size_t i = 0; i + p.size() <= s.size(); i++) {
        string win = s.substr(i, p.size());
        sort(win.begin(), win.end());
        if (win == target) res.push_back((int)i);
    }
    return res;
}
