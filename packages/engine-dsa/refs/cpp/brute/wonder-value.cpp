int solve(string& s) {
    long long total = 0;
    int n = s.size();
    for (int j = 0; j < n; j++) {
        if (s[j] != 'o') continue;
        long long left = 0;
        for (int i = 0; i + 1 < j; i++) if (s[i] == 'v' && s[i + 1] == 'v') left++;
        long long right = 0;
        for (int i = j + 1; i + 1 < n; i++) if (s[i] == 'v' && s[i + 1] == 'v') right++;
        total += left * right;
    }
    return (int) total;
}
