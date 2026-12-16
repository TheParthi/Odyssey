static void buildPPB(const string& letters, vector<bool>& used, string& path, vector<string>& out) {
    if (path.size() == letters.size()) {
        if (path == string(path.rbegin(), path.rend())) out.push_back(path);
        return;
    }
    for (size_t i = 0; i < letters.size(); i++) {
        if (used[i] || (i > 0 && letters[i] == letters[i - 1] && !used[i - 1])) continue;
        used[i] = true; path.push_back(letters[i]);
        buildPPB(letters, used, path, out);
        path.pop_back(); used[i] = false;
    }
}

vector<string> solve(string& s) {
    string letters = s;
    sort(letters.begin(), letters.end());
    vector<bool> used(letters.size(), false);
    vector<string> out;
    string path;
    buildPPB(letters, used, path, out);
    return out;
}
