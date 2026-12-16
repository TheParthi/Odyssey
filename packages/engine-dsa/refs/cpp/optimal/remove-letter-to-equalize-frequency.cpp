bool solve(string& word) {
    int cnt[26] = {0};
    for (char ch : word) cnt[ch - 'a']++;
    for (int c = 0; c < 26; c++) {
        if (cnt[c] == 0) continue;
        cnt[c]--;
        int first = -1;
        bool ok = true;
        for (int x : cnt) {
            if (x == 0) continue;
            if (first == -1) first = x;
            else if (x != first) { ok = false; break; }
        }
        if (ok) return true;
        cnt[c]++;
    }
    return false;
}
