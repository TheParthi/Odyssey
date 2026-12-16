bool solve(int n) {
    int fact[10] = {1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880};
    string text = to_string(n);
    long long sum = 0;
    for (char ch : text) sum += fact[ch - '0'];
    string want = text, got = to_string(sum);
    sort(want.begin(), want.end());
    sort(got.begin(), got.end());
    return want == got;
}
