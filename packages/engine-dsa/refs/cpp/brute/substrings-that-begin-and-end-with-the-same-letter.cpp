int solve(string& s) {
    int count = 0;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        for (int j = i; j < n; j++) {
            if (s[i] == s[j]) {
                count++;
            }
        }
    }
    return count;
}
