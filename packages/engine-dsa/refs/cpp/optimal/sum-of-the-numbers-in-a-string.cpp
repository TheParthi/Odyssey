int solve(string& s) {
    long long total = 0, num = 0;
    for (char c : s) {
        if (c >= '0' && c <= '9') num = num * 10 + (c - '0');
        else { total += num; num = 0; }
    }
    return (int)(total + num);
}
