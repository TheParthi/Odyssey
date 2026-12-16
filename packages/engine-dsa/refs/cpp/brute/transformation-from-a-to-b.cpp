vector<int> solve(int a, int b) {
    unordered_map<long long, long long> from;
    from[a] = 0;
    vector<long long> queue{a};
    for (size_t head = 0; head < queue.size(); head++) {
        long long x = queue[head];
        if (x == b) break;
        for (long long y : {x * 2, x * 10 + 1}) {
            if (y <= b && !from.count(y)) { from[y] = x; queue.push_back(y); }
        }
    }
    if (!from.count(b)) return {};
    vector<int> path{b};
    while (path.front() != a) path.insert(path.begin(), (int)from[path.front()]);
    return path;
}
