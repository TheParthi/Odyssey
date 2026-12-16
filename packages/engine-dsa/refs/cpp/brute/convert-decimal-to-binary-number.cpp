string solve(int n) {
    int place = 1;
    while (place * 2 <= n) place *= 2;
    int left = n;
    string out;
    while (place >= 1) {
        if (left >= place) {
            left -= place;
            out += '1';
        } else {
            out += '0';
        }
        place = place / 2;
    }
    return out;
}
