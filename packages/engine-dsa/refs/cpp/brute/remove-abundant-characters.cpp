string solve(string& s, int k) {
    string out;
    for (size_t i = 0; i < s.size(); i++) {
        int count = 0;
        for (size_t j = 0; j < s.size(); j++) if (s[j] == s[i]) count++;
        if (count < k) out += s[i];
    }
    return out;
}
