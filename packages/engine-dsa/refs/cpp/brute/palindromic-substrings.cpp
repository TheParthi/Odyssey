int solve(string& s) {
    int n = s.size();
    int count = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i; j < n; j++) {
            int lo = i, hi = j;
            while (lo < hi && s[lo] == s[hi]) {
                lo++;
                hi--;
            }
            if (lo >= hi) count++;
        }
    }
    return count;
}
