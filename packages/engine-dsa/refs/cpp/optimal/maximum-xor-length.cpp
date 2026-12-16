int solve(string& s) {
    int first[2] = {0, -1};
    int p = 0, best = 0;
    for (int r = 0; r < (int)s.size(); r++) {
        p ^= s[r] - '0';
        if (first[p] == -1) first[p] = r + 1;
        if (first[1 - p] != -1) best = max(best, r + 1 - first[1 - p]);
    }
    return best;
}
