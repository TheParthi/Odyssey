int solve(string& a, string& b) {
    int limit = (b.size() + a.size() - 1) / a.size() + 1;
    string text;
    for (int k = 1; k <= limit; k++) {
        text += a;
        for (size_t start = 0; start + b.size() <= text.size(); start++)
            if (text.compare(start, b.size(), b) == 0) return k;
    }
    return -1;
}
