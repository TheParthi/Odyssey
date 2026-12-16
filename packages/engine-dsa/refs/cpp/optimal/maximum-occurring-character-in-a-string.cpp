string solve(string& s) {
    int counts[26] = {0};
    for (char ch : s) counts[ch - 'a']++;
    int best = 0;
    for (int c = 1; c < 26; c++) if (counts[c] > counts[best]) best = c;
    return string(1, (char)('a' + best));
}
