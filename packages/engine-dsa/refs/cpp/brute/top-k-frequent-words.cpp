vector<string> solve(vector<string>& words, int k) {
    unordered_map<string, int> freq;
    for (auto& w : words) freq[w]++;
    vector<string> keys;
    for (auto& kv : freq) keys.push_back(kv.first);
    sort(keys.begin(), keys.end(), [&](const string& a, const string& b) {
        if (freq[a] != freq[b]) return freq[a] > freq[b];
        return a < b;
    });
    if ((int)keys.size() > k) keys.resize(k);
    return keys;
}
