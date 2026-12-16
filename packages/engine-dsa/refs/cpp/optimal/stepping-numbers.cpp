vector<int> solve(int low, int high) {
    vector<int> result;
    if (low == 0) result.push_back(0);
    deque<long long> queue;
    for (long long d = 1; d <= 9; d++) queue.push_back(d);
    while (!queue.empty()) {
        long long x = queue.front();
        queue.pop_front();
        if (x >= low && x <= high) result.push_back((int)x);
        long long d = x % 10;
        if (d > 0 && x * 10 + d - 1 <= high) queue.push_back(x * 10 + d - 1);
        if (d < 9 && x * 10 + d + 1 <= high) queue.push_back(x * 10 + d + 1);
    }
    return result;
}
