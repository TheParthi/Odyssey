int solve(string& low, string& high) {
    char flip[128] = {0};
    flip['0'] = '0'; flip['1'] = '1'; flip['6'] = '9'; flip['8'] = '8'; flip['9'] = '6';
    int count = 0;
    long long hi = stoll(high);
    for (long long x = stoll(low); x <= hi; x++) {
        string s = to_string(x);
        int L = s.size();
        bool ok = true;
        for (int j = 0; j < L - j; j++) {
            if (flip[(int)s[j]] != s[L - 1 - j]) { ok = false; break; }
        }
        if (ok) count++;
    }
    return count;
}
