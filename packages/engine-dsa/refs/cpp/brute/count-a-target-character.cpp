int solve(string& s, string& target) {
    unordered_map<char, int> freq;
    for (char c : s) freq[c]++;
    auto it = freq.find(target[0]);
    return it == freq.end() ? 0 : it->second;
}
