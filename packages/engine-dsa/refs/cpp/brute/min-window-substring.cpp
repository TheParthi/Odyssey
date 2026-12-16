string solve(string& s, string& t) {
    string best;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        unordered_map<char, int> need;
        for (char c : t) need[c]++;
        int missing = t.size();
        for (int j = i; j < n; j++) {
            if (need[s[j]] > 0) missing--;
            need[s[j]]--;
            if (missing == 0) {
                if (best.empty() || j - i + 1 < (int)best.size()) best = s.substr(i, j - i + 1);
                break;
            }
        }
    }
    return best;
}
