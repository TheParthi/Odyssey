int solve(string& s) {
    int total = 0, n = s.size();
    for (int i = 0; i < n; i++) {
        int seen[3] = {0, 0, 0};
        for (int j = i; j < n; j++) {
            seen[s[j] - 'a'] = 1;
            if (seen[0] + seen[1] + seen[2] == 3) total++;
        }
    }
    return total;
}
