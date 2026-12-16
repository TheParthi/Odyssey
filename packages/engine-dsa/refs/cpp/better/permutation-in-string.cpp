bool solve(string& s1, string& s2) {
    size_t m = s1.size();
    map<char, int> need;
    for (char c : s1) need[c]++;
    for (size_t i = 0; i + m <= s2.size(); i++) {
        map<char, int> rest = need;
        bool ok = true;
        for (size_t j = i; j < i + m && ok; j++) {
            rest[s2[j]]--;
            ok = rest[s2[j]] >= 0;
        }
        if (ok) return true;
    }
    return false;
}
