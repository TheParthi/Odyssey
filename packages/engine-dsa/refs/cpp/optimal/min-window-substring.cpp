string solve(string& s, string& t) {
    unordered_map<char, int> need;
    for (char c : t) need[c]++;
    int missing = t.size(), left = 0, start = 0, len = INT_MAX;
    for (int right = 0; right < (int)s.size(); right++) {
        if (need[s[right]] > 0) missing--;
        need[s[right]]--;
        while (missing == 0) {
            if (right - left + 1 < len) {
                start = left;
                len = right - left + 1;
            }
            if (++need[s[left]] > 0) missing++;
            left++;
        }
    }
    return len == INT_MAX ? "" : s.substr(start, len);
}
