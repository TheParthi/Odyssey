int solve(int k, int digit1, int digit2) {
    vector<int> ds = digit1 == digit2 ? vector<int>{digit1} : vector<int>{min(digit1, digit2), max(digit1, digit2)};
    deque<int> queue;
    unordered_set<int> seen;
    for (int d : ds) if (d > 0) queue.push_back(d);
    while (!queue.empty()) {
        int x = queue.front(); queue.pop_front();
        if (x > k && x % k == 0) return x;
        for (int d : ds) {
            int y = x * 10 + d;
            if (y > 99999) break;
            if (y > k && seen.count(y % k)) continue;
            if (y > k) seen.insert(y % k);
            queue.push_back(y);
        }
    }
    return -1;
}
