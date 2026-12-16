string solve(string& s) {
    map<char, int> count;
    for (char ch : s) count[ch]++;
    auto cmp = [](const pair<int, char>& a, const pair<int, char>& b) {
        if (a.first != b.first) return a.first < b.first;
        return a.second > b.second;
    };
    priority_queue<pair<int, char>, vector<pair<int, char>>, decltype(cmp)> heap(cmp);
    for (auto& kv : count) heap.push({kv.second, kv.first});
    string out;
    while (heap.size() >= 2) {
        auto a = heap.top(); heap.pop();
        auto b = heap.top(); heap.pop();
        out += a.second;
        out += b.second;
        if (a.first > 1) heap.push({a.first - 1, a.second});
        if (b.first > 1) heap.push({b.first - 1, b.second});
    }
    if (heap.size() == 1) {
        if (heap.top().first > 1) return "";
        out += heap.top().second;
    }
    return out;
}
