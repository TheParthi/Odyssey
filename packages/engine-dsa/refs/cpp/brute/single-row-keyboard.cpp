int solve(string& keyboard, string& word) {
    int at = 0;
    int total = 0;
    for (char c : word) {
        int pos = 0;
        while (keyboard[pos] != c) {
            pos++;
        }
        total += abs(pos - at);
        at = pos;
    }
    return total;
}
