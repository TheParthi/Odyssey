string solve(string& s) {
    char best = s[0];
    int bestCount = 0;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        int count = 0;
        for (int j = 0; j < n; j++) {
            if (s[j] == s[i]) {
                count++;
            }
        }
        if (count > bestCount || (count == bestCount && s[i] < best)) {
            best = s[i];
            bestCount = count;
        }
    }
    return string(1, best);
}
