string solve(int n, int k) {
    long long left = k;
    int first = n - 2;
    while (left > n - 1 - first) { left -= n - 1 - first; first--; }
    int second = (int)(n - left);
    string chars(n, 'a');
    chars[first] = 'b';
    chars[second] = 'b';
    return chars;
}
