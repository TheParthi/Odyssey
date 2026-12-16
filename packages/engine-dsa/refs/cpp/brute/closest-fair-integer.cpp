int solve(int n) {
    long long k = n;
    while (true) {
        string digits = to_string(k);
        if (digits.size() % 2 == 1) { long long p = 1; for (size_t i = 0; i < digits.size(); i++) p *= 10; k = p; continue; }
        int even = 0;
        for (char ch : digits) if ((ch - '0') % 2 == 0) even++;
        if (even * 2 == (int)digits.size()) return (int)k;
        k++;
    }
}
