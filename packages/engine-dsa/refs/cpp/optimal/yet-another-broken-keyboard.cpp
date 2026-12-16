int solve(string& s, vector<string>& keys) {
    bool ok[256] = {false};
    for (auto& key : keys) if (!key.empty()) ok[(unsigned char)key[0]] = true;
    long long run = 0, count = 0;
    for (char ch : s) {
        run = ok[(unsigned char)ch] ? run + 1 : 0;
        count += run;
    }
    return (int)count;
}
