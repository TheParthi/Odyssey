string solve(string& compressed) {
    map<char, long long> totals;
    size_t i = 0, n = compressed.size();
    while (i < n) {
        char letter = compressed[i];
        size_t j = i + 1;
        long long num = 0;
        while (j < n && compressed[j] >= '0' && compressed[j] <= '9') num = num * 10 + (compressed[j++] - '0');
        totals[letter] += num;
        i = j;
    }
    string out;
    for (auto& p : totals) out += p.first + to_string(p.second);
    return out;
}
