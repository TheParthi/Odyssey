int solve(string& s, int k) {
    unordered_map<char, int> count;
    int left = 0, best = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        count[s[right]]++;
        while ((int)count.size() > k) {
            char c = s[left++];
            if (--count[c] == 0) count.erase(c);
        }
        best = max(best, right - left + 1);
    }
    return best;
}
