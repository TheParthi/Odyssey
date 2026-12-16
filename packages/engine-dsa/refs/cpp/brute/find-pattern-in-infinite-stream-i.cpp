int solve(vector<int>& bits, vector<int>& pattern) {
    int m = (int) pattern.size();
    vector<int> seen;
    size_t pos = 0;
    while (true) {
        seen.push_back(bits[pos % bits.size()]);
        pos++;
        int start = (int) seen.size() - m;
        if (start < 0) continue;
        int k = 0;
        while (k < m && seen[start + k] == pattern[k]) k++;
        if (k == m) return start;
    }
}
