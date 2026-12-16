string solve(string& ch) {
    string lower = "abcdefghijklmnopqrstuvwxyz", upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (size_t i = 0; i < lower.size(); i++)
        if (string(1, lower[i]) == ch) return string(1, upper[i]);
    return ch;
}
