bool solve(int n) {
    string sq = to_string((long long)n * n);
    string t = to_string(n);
    for (size_t k = 1; k <= t.size(); k++) {
        if (sq[sq.size() - k] != t[t.size() - k]) return false;
    }
    return true;
}
