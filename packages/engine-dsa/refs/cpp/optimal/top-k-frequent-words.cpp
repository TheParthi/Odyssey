vector<string> solve(vector<string>& words, int k) {
    unordered_map<string, int> cnt;
    for (auto& w : words) cnt[w]++;
    auto worse = [&](const string& a, const string& b) { return cnt[a] != cnt[b] ? cnt[a] > cnt[b] : a < b; };
    priority_queue<string, vector<string>, decltype(worse)> heap(worse);
    for (auto& [w, c] : cnt) { heap.push(w); if ((int)heap.size() > k) heap.pop(); }
    vector<string> out(heap.size());
    for (int i = (int)out.size() - 1; i >= 0; i--) { out[i] = heap.top(); heap.pop(); }
    return out;
}
