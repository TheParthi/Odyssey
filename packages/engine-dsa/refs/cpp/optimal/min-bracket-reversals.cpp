int solve(string& s) {
    if (s.size() % 2 == 1) return -1;
    int open = 0, flips = 0;
    for (char ch : s) {
        if (ch == '(') open++;
        else if (open > 0) open--;
        else {
            flips++;
            open = 1;
        }
    }
    return flips + open / 2;
}
