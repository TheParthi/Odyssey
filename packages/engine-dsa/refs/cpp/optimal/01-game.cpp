bool solve(string& s) {
    int zeros = 0, ones = 0;
    for (char c : s) if (c == '0') zeros++; else ones++;
    int moves = min(zeros, ones);
    return moves % 2 == 1;
}
