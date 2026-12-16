int solve(string& s) {
    unordered_set<string> found;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j <= n; j++) {
            string sub = s.substr(i, j - i);
            int cnt[10] = {0};
            for (char ch : sub) {
                cnt[ch - '0']++;
            }
            int first = 0;
            bool equal = true;
            for (int c : cnt) {
                if (c == 0) {
                    continue;
                }
                if (first == 0) {
                    first = c;
                } else if (c != first) {
                    equal = false;
                    break;
                }
            }
            if (equal) {
                found.insert(sub);
            }
        }
    }
    return found.size();
}
