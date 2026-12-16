int solve(vector<int>& stalls, int cows) {
    vector<int> s = stalls;
    sort(s.begin(), s.end());
    int best = 0;
    for (int d = 1; d <= s.back() - s[0]; d++) {
        int placed = 1, last = s[0];
        for (size_t i = 1; i < s.size(); i++)
            if (s[i] - last >= d) {
                placed++;
                last = s[i];
            }
        if (placed < cows) break;
        best = d;
    }
    return best;
}
