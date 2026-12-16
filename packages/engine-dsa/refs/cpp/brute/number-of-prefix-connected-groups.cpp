int solve(vector<string>& words, int k) {
    int n = words.size(), groups = 0;
    for (int i = 0; i < n; i++) {
        if ((int)words[i].size() < k) continue;
        string pre = words[i].substr(0, k);
        bool seenBefore = false;
        int later = 0;
        for (int j = 0; j < n; j++) {
            if (j == i || (int)words[j].size() < k || words[j].substr(0, k) != pre) continue;
            if (j < i) seenBefore = true;
            else later++;
        }
        if (!seenBefore && later > 0) groups++;
    }
    return groups;
}
