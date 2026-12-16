int solve(string& ch) {
    string digits = "0123456789";
    int k = 0;
    while (digits[k] != ch[0]) k++;
    return k;
}
