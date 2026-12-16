string solve(int P, int R, int Y) {
    long long total = (long long)P * R * Y;
    string sign = total < 0 ? "-" : "";
    long long t = llabs(total);
    char buf[4];
    snprintf(buf, sizeof buf, "%02lld", t % 100);
    return sign + to_string(t / 100) + "." + buf;
}
