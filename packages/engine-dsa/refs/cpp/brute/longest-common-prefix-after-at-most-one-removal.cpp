int solve(string& s, string& t) {
    int best = 0;
    for (int k = -1; k < (int) s.size(); k++) {
        string r = k < 0 ? s : s.substr(0, k) + s.substr(k + 1);
        int p = 0;
        while (p < (int) r.size() && p < (int) t.size() && r[p] == t[p]) p++;
        best = max(best, p);
    }
    return best;
}
