string solve(int n) {
    string text = to_string(n);
    if (text == "0") return "Zero";
    if (text[0] == '-') return "Negative";
    return "Positive";
}
