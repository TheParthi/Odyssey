int solve(string& s, int num1, int num2) {
    int count = 0;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        long long zeros = 0;
        long long ones = 0;
        for (int j = i; j < n; j++) {
            if (s[j] == '0') {
                zeros++;
            } else {
                ones++;
            }
            if (zeros * num2 == ones * num1) {
                count++;
            }
        }
    }
    return count;
}
