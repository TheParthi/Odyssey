vector<int> solve(vector<int>& arr) {
    unordered_map<int, int> freq;
    for (int x : arr) freq[x]++;
    vector<int> keys;
    for (auto& p : freq) keys.push_back(p.first);
    sort(keys.begin(), keys.end(), [&](int a, int b) {
        if (freq[a] != freq[b]) return freq[a] > freq[b];
        return a < b;
    });
    vector<int> out;
    for (int key : keys) for (int c = 0; c < freq[key]; c++) out.push_back(key);
    return out;
}
