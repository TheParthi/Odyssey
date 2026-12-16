string solve(int x, int n) {
    string line;
    for (int k = 0; k < n; k++) {
        if (k > 0) line += " ";
        line += to_string(x);
    }
    return line;
}
