int solve(int N) {
    string text = to_string(N);
    int sum = 0;
    for (char ch : text) if (ch >= '0' && ch <= '9') sum += ch - '0';
    return sum;
}
