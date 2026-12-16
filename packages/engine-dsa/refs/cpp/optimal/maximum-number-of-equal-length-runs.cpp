int solve(string& s) {
    unordered_map<int, int> freq;
    int best = 0;
    for (size_t i = 0; i < s.size();) {
        size_t j = i;
        while (j < s.size() && s[j] == s[i]) j++;
        best = max(best, ++freq[j - i]);
        i = j;
    }
    return best;
}
