int solve(string& s) {
    unordered_map<char, int> freq;
    for (char ch : s) freq[ch]++;
    int total = 0;
    for (auto& [c, fc] : freq) {
        char m = c >= 97 ? (char)(219 - c) : (char)(105 - c);
        auto it = freq.find(m);
        int fm = it == freq.end() ? 0 : it->second;
        if (c < m || fm == 0) total += abs(fc - fm);
    }
    return total;
}
