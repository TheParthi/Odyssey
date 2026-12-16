string solve(string& n) {
    long long value = stoll(n);
    long long dist = 1;
    while (true) {
        string s = to_string(value - dist);
        if (value - dist >= 0 && s == string(s.rbegin(), s.rend())) return s;
        s = to_string(value + dist);
        if (s == string(s.rbegin(), s.rend())) return s;
        dist++;
    }
}
