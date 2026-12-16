vector<string> solve(string start, string end, int step) {
    vector<string> out;
    int y = stoi(start.substr(0, 4));
    int m = stoi(start.substr(5, 2));
    int d = stoi(start.substr(8, 2));
    int gap = 0;
    string cur = start;
    int base[] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    while (cur <= end) {
        if (gap % step == 0) out.push_back(cur);
        bool leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
        int len = (m == 2 && leap) ? 29 : base[m - 1];
        d++;
        if (d > len) {
            d = 1;
            m++;
        }
        if (m > 12) {
            m = 1;
            y++;
        }
        gap++;
        char buf[16];
        snprintf(buf, sizeof buf, "%04d-%02d-%02d", y, m, d);
        cur = buf;
    }
    return out;
}
