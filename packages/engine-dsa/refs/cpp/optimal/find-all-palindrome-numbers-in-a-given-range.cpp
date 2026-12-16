vector<int> solve(int lo, int hi) {
    vector<int> out;
    string los = to_string(lo);
    int shortest = los.size(), longest = to_string(hi).size();
    for (int len = shortest; len <= longest; len++) {
        int half = (len + 1) / 2;
        int limit = 1;
        for (int i = 0; i < half; i++) limit *= 10;
        int h = len == shortest ? stoi(los.substr(0, half)) : limit / 10;
        for (; h < limit; h++) {
            string s = to_string(h);
            string tail = s.substr(0, len - half);
            reverse(tail.begin(), tail.end());
            long long p = stoll(s + tail);
            if (p > hi) break;
            if (p >= lo) out.push_back((int)p);
        }
    }
    return out;
}
