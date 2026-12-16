string solve(string& date) {
    int y = stoi(date.substr(0, 4));
    int m = stoi(date.substr(5, 2));
    int d = stoi(date.substr(8, 2));
    bool leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
    int days[12] = {31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    int dayOfYear = d;
    for (int k = 0; k < m - 1; k++) dayOfYear += days[k];
    int target = dayOfYear + 1;
    int yearLength = leap ? 366 : 365;
    if (target > yearLength) {
        y++;
        target = 1;
    }
    int month = 1;
    while (target > days[month - 1]) {
        target -= days[month - 1];
        month++;
    }
    char buf[32];
    snprintf(buf, sizeof buf, "%d-%02d-%02d", y, month, target);
    return buf;
}
