bool solve(int n) {
    string text = to_string(n);
    int k = text.size();
    long long sum = 0;
    for (int i = 0; i < k; i++) {
        long long p = 1;
        for (int t = 0; t < k; t++) p = p * (text[i] - '0');
        sum = sum + p;
    }
    return sum == n;
}
