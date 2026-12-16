int solve(vector<int>& bits, vector<int>& pattern) {
    int m = (int) pattern.size();
    deque<int> last;
    int index = 0;
    size_t pos = 0;
    while (true) {
        last.push_back(bits[pos % bits.size()]);
        pos++;
        index++;
        if ((int) last.size() > m) last.pop_front();
        if ((int) last.size() < m) continue;
        int k = 0;
        while (k < m && last[k] == pattern[k]) k++;
        if (k == m) return index - m;
    }
}
