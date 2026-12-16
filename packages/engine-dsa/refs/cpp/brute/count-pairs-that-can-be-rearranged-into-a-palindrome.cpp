int solve(vector<string>& words) {
    int count = 0;
    for (size_t i = 0; i < words.size(); i++) {
        for (size_t j = i + 1; j < words.size(); j++) {
            int freq[26] = {0};
            for (char ch : words[i] + words[j]) freq[ch - 'a']++;
            int odd = 0;
            for (int f : freq) if (f % 2 == 1) odd++;
            if (odd <= 1) count++;
        }
    }
    return count;
}
