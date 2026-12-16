bool solve(int n) {
    string text = to_string(n);
    string from = "01689";
    string to = "01986";
    string rotated;
    for (int i = (int)text.size() - 1; i >= 0; i--) {
        size_t j = from.find(text[i]);
        if (j == string::npos) return false;
        rotated += to[j];
    }
    return stoll(rotated) != n;
}
