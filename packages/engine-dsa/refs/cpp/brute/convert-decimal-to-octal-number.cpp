string solve(int n) {
    int place = 1;
    while (place * 8 <= n) place *= 8;
    int left = n;
    string out;
    while (place >= 1) {
        int d = 0;
        while (left >= place) {
            left -= place;
            d++;
        }
        out += char('0' + d);
        place = place / 8;
    }
    return out;
}
