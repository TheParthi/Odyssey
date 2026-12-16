int solve(string& s, int count) {
    int answer = 0, n = s.size();
    for (int u = 1; u <= 26; u++) {
        long long len = (long long)u * count;
        if (len > n) break;
        int freq[26] = {0};
        int exact = 0;
        for (int j = 0; j < n; j++) {
            int a = s[j] - 'a';
            freq[a]++;
            if (freq[a] == count) exact++;
            else if (freq[a] == count + 1) exact--;
            int i = j - (int)len;
            if (i >= 0) {
                int b = s[i] - 'a';
                freq[b]--;
                if (freq[b] == count) exact++;
                else if (freq[b] == count - 1) exact--;
            }
            if (exact == u) answer++;
        }
    }
    return answer;
}
