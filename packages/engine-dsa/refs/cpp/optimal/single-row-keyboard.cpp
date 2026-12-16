int solve(string& keyboard, string& word) {
    int where[256] = {0};
    for (int k = 0; k < (int)keyboard.size(); k++) where[(unsigned char)keyboard[k]] = k;
    int at = 0, total = 0;
    for (unsigned char c : word) {
        int p = where[c];
        total += abs(p - at);
        at = p;
    }
    return total;
}
