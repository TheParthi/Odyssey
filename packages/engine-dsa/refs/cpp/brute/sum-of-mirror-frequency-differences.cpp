int solve(string& s) {
    string halves = "abcdefghijklm01234";
    int total = 0;
    for (char c : halves) {
        char m = c >= 'a' ? (char)(219 - c) : (char)(105 - c);
        int fc = 0, fm = 0;
        for (char ch : s) {
            if (ch == c) fc++;
            if (ch == m) fm++;
        }
        total += abs(fc - fm);
    }
    return total;
}
