static int countText(const string& s) {
    if (s.empty()) return 0;
    int rest = countText(s.substr(1));
    return 1 + rest;
}

int solve(int N) {
    return countText(to_string(N));
}
