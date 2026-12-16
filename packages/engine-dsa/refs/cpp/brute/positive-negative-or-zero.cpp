string solve(int N) {
    string text = to_string(N);
    if (text[0] == '-') return "Negative";
    bool allZero = true;
    for (char ch : text)
        if (ch != '0') allZero = false;
    if (allZero) return "Zero";
    return "Positive";
}
