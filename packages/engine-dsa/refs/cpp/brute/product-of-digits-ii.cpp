static int productText(const string& s) {
    if (s.size() == 1) return s[0] - '0';
    int rest = productText(s.substr(1));
    return (s[0] - '0') * rest;
}

int solve(int N) {
    return productText(to_string(N));
}
