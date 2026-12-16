string solve(string& expression) {
    string s = expression;
    while (s.size() > 1) {
        size_t q = s.rfind('?');
        char pick = s[q - 1] == 'T' ? s[q + 1] : s[q + 3];
        s = s.substr(0, q - 1) + string(1, pick) + s.substr(q + 4);
    }
    return s;
}
