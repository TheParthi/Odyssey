bool solve(string& s) {
    int n = s.size();
    for (int size = 1; size < n; size++) {
        if (n % size != 0) continue;
        string piece = s.substr(0, size), built;
        for (int t = 0; t < n / size; t++) built += piece;
        if (built == s) return true;
    }
    return false;
}
