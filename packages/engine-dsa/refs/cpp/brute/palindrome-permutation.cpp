bool solve(string& s) {
    int odd = 0;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        if ((int)s.find(s[i]) == i) {
            int count = 0;
            for (int j = 0; j < n; j++) {
                if (s[j] == s[i]) {
                    count++;
                }
            }
            if (count % 2 == 1) {
                odd++;
            }
        }
    }
    return odd <= 1;
}
