bool solve(int n) {
    string text = to_string(n);
    return text == string(text.rbegin(), text.rend());
}
