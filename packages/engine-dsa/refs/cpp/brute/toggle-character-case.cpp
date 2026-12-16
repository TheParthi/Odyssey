string solve(string& ch) {
    string lower = "abcdefghijklmnopqrstuvwxyz";
    string upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (int k = 0; k < 26; k++) {
        if (string(1, lower[k]) == ch) return string(1, upper[k]);
        if (string(1, upper[k]) == ch) return string(1, lower[k]);
    }
    return ch;
}
