string solve(string& s) {
    string out;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        int count = 0;
        for (int j = 0; j < n; j++) {
            if (s[j] == s[i]) {
                count++;
            }
        }
        if (count == 1) {
            if (!out.empty()) {
                out += ',';
            }
            out += s[i];
        }
    }
    return out;
}
