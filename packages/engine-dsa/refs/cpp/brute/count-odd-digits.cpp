int solve(int n) {
    int odd = 0;
    for (char ch : to_string(n))
        if (isdigit((unsigned char)ch) && (ch - '0') % 2 == 1) odd++;
    return odd;
}
