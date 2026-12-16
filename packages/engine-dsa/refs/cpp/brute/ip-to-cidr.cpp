vector<string> solve(string& ip, int n) {
    long long x = 0;
    stringstream ss(ip);
    string part;
    while (getline(ss, part, '.')) x = x * 256 + stoll(part);
    long long left = n;
    vector<string> out;
    while (left > 0) {
        int len;
        long long size = 1;
        for (len = 0; len <= 32; len++) {
            size = 1LL << (32 - len);
            if (x % size == 0 && size <= left) break;
        }
        out.push_back(to_string(x / 16777216) + "." + to_string(x / 65536 % 256) + "." + to_string(x / 256 % 256) + "." + to_string(x % 256) + "/" + to_string(len));
        x += size;
        left -= size;
    }
    return out;
}
