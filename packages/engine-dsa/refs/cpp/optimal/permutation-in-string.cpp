bool solve(string& s1, string& s2) {
    int m = s1.size();
    unordered_map<char, int> need;
    for (char c : s1) need[c]++;
    int missing = m;
    for (int r = 0; r < (int)s2.size(); r++) {
        char ch = s2[r];
        if (need[ch] > 0) missing--;
        need[ch]--;
        if (r >= m) {
            char gone = s2[r - m];
            need[gone]++;
            if (need[gone] > 0) missing++;
        }
        if (missing == 0) return true;
    }
    return false;
}
