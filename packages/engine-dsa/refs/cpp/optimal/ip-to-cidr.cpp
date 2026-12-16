vector<string> solve(string& ip, int n) {
    long long x = 0, cur = 0;
    for (char ch : ip + ".") {
        if (ch == '.') { x = x * 256 + cur; cur = 0; } else cur = cur * 10 + (ch - '0');
    }
    long long left = n;
    vector<string> out;
    while (left > 0) {
        long long step = x == 0 ? (1LL << 32) : (x & -x);
        while (step > left) step /= 2;
        int len = 32 - __builtin_ctzll(step);
        out.push_back(to_string((x >> 24) & 255) + "." + to_string((x >> 16) & 255) + "." + to_string((x >> 8) & 255) + "." + to_string(x & 255) + "/" + to_string(len));
        x += step;
        left -= step;
    }
    return out;
}
