string solve(int N) {
    string text;
    for (int i = 1; i <= N; i++) {
        if (i > 1) text += ' ';
        text += to_string(i);
    }
    return text;
}
