int solve(string& s, int k) {
    unordered_map<char, int> count;
    int left = 0, top = 0, best = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        top = max(top, ++count[s[right]]);
        while (right - left + 1 - top > k) {
            count[s[left]]--;
            left++;
        }
        best = max(best, right - left + 1);
    }
    return best;
}
