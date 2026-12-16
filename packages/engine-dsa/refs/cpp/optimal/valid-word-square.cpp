bool solve(vector<string>& words) {
    int n = words.size();
    for (int r = 0; r < n; r++) {
        string& w = words[r];
        for (int c = 0; c < (int)w.size(); c++) {
            if (c >= n || r >= (int)words[c].size()) return false;
            if (w[c] != words[c][r]) return false;
        }
    }
    return true;
}
