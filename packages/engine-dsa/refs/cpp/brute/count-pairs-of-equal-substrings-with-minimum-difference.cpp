int solve(string& first, string& second) {
    int best = INT_MAX;
    int count = 0;
    int n = first.size();
    int m = second.size();
    for (int i = 0; i < n; i++) {
        for (int x = 0; x < m; x++) {
            int len = 0;
            while (i + len < n && x + len < m && first[i + len] == second[x + len]) {
                int diff = i + len - x;
                if (diff < best) {
                    best = diff;
                    count = 1;
                } else if (diff == best) {
                    count++;
                }
                len++;
            }
        }
    }
    return count;
}
