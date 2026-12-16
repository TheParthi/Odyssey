static void buildPerm(string& chars, vector<bool>& used, string& path, vector<string>& out) {
    if (path.size() == chars.size()) { out.push_back(path); return; }
    for (size_t i = 0; i < chars.size(); i++) {
        if (used[i]) continue;
        if (i > 0 && chars[i] == chars[i - 1] && !used[i - 1]) continue;
        used[i] = true;
        path.push_back(chars[i]);
        buildPerm(chars, used, path, out);
        path.pop_back();
        used[i] = false;
    }
}

vector<string> solve(string& s) {
    string chars = s;
    sort(chars.begin(), chars.end());
    vector<bool> used(chars.size(), false);
    vector<string> out;
    string path;
    buildPerm(chars, used, path, out);
    return out;
}
