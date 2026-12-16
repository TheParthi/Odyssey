int solve(int n) {
    string text = to_string(n);
    string reversed(text.rbegin(), text.rend());
    return (int)stoll(reversed);
}
