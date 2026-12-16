int solve(int k, int digit1, int digit2) {
    vector<int> ds = digit1 == digit2 ? vector<int>{digit1} : vector<int>{min(digit1, digit2), max(digit1, digit2)};
    vector<int> queue;
    for (int d : ds) if (d > 0) queue.push_back(d);
    size_t head = 0;
    while (head < queue.size()) {
        int x = queue[head++];
        if (x > k && x % k == 0) return x;
        for (int d : ds) {
            int y = x * 10 + d;
            if (y <= 99999) queue.push_back(y);
        }
    }
    return -1;
}
