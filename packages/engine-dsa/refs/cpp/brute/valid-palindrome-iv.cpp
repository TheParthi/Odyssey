bool solve(string& s) {
    string rev(s.rbegin(), s.rend());
    int diff = 0;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] != rev[i]) {
            diff++;
        }
    }
    return diff <= 4;
}
