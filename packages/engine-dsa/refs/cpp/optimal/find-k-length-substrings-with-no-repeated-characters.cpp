int solve(string& s, int k) {
    unordered_map<char, int> count;
    int left = 0, ans = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        char r = s[right];
        count[r]++;
        while (count[r] > 1 || right - left + 1 > k) {
            if (--count[s[left]] == 0) count.erase(s[left]);
            left++;
        }
        if (right - left + 1 == k) ans++;
    }
    return ans;
}
