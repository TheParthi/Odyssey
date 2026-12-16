int solve(vector<int>& bits, vector<int>& pattern) {
    int m = pattern.size();
    long long full = (1LL << m) - 1, want = 0, recent = 0;
    for (int k = 0; k < m; k++) want = want * 2 + pattern[k];
    int index = 0;
    size_t pos = 0;
    while (true) {
        int bit = bits[pos % bits.size()];
        pos++;
        recent = (recent * 2 + bit) & full;
        index++;
        if (index >= m && recent == want) return index - m;
    }
}
