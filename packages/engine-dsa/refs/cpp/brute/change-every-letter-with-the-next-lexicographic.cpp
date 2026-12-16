string solve(string& s) {
    const string small = "abcdefghijklmnopqrstuvwxyz";
    const string big = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    string out;
    for (size_t i = 0; i < s.size(); i++) {
        char next = s[i];
        for (int k = 0; k < 26; k++) {
            if (small[k] == s[i]) { next = small[(k + 1) % 26]; break; }
            if (big[k] == s[i]) { next = big[(k + 1) % 26]; break; }
        }
        out += next;
    }
    return out;
}
