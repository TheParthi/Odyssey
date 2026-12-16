static void buildPSB(const string& s, vector<bool>& used, const string& path, set<string>& found) {
    if (path.size() == s.size()) { found.insert(path); return; }
    for (size_t i = 0; i < s.size(); i++) {
        if (!used[i]) { used[i] = true; buildPSB(s, used, path + s[i], found); used[i] = false; }
    }
}

vector<string> solve(string& s) {
    vector<bool> used(s.size(), false);
    set<string> found;
    buildPSB(s, used, "", found);
    return vector<string>(found.begin(), found.end());
}
