int solve(int k, string& s) {
    const string pattern = "RGB";
    int best = k;
    for (int shift = 0; shift < 3; shift++) {
        int wrong = 0;
        for (int i = 0; i < (int)s.size(); i++) {
            if (s[i] != pattern[(i + shift) % 3]) wrong++;
            if (i >= k && s[i - k] != pattern[(i - k + shift) % 3]) wrong--;
            if (i >= k - 1) best = min(best, wrong);
        }
    }
    return best;
}
