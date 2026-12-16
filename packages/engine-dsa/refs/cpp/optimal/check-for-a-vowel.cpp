bool solve(string& ch) {
    int mask = (1 << 0) | (1 << 4) | (1 << 8) | (1 << 14) | (1 << 20);
    int idx = (((unsigned char)ch[0]) | 32) - 97;
    if (idx < 0 || idx >= 32) return false;
    return ((mask >> idx) & 1) == 1;
}
