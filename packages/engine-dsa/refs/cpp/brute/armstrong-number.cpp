bool solve(int n) {
    string text = to_string(n);
    long long sum = 0;
    for (char ch : text) {
        long long p = 1;
        for (size_t i = 0; i < text.size(); i++) p *= ch - '0';
        sum += p;
    }
    return sum == n;
}
