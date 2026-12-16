int solve(string& s) {
    int total = 0;
    for (size_t i = 0; i < s.size(); i++) {
        int freq[26] = {0};
        for (size_t j = i; j < s.size(); j++) {
            freq[s[j] - 'a']++;
            int mx = 0, mn = INT_MAX;
            for (int f : freq) if (f > 0) { mx = max(mx, f); mn = min(mn, f); }
            total += mx - mn;
        }
    }
    return total;
}
