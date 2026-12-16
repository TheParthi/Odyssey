static void ppBuild(const string& half, vector<bool>& used, string& path, const string& mid, vector<string>& out) {
    if (path.size() == half.size()) {
        out.push_back(path + mid + string(path.rbegin(), path.rend()));
        return;
    }
    for (size_t i = 0; i < half.size(); i++) {
        if (used[i] || (i > 0 && half[i] == half[i - 1] && !used[i - 1])) continue;
        used[i] = true;
        path.push_back(half[i]);
        ppBuild(half, used, path, mid, out);
        path.pop_back();
        used[i] = false;
    }
}

vector<string> solve(string& s) {
    int count[26] = {0};
    for (char ch : s) count[ch - 'a']++;
    string mid, half;
    for (int c = 0; c < 26; c++) {
        if (count[c] % 2 == 1) {
            if (!mid.empty()) return {};
            mid = string(1, 'a' + c);
        }
        half += string(count[c] / 2, 'a' + c);
    }
    vector<bool> used(half.size(), false);
    vector<string> out;
    string path;
    ppBuild(half, used, path, mid, out);
    return out;
}
