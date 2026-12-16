int solve(int N) {
    string s = to_string(N), text;
    for (int k = (int)s.size() - 1; k >= 0; k--) text += s[k];
    return (int)stoll(text);
}
