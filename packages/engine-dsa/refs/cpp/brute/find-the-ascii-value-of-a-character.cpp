int solve(string& c) {
    int code = 32;
    while (string(1, (char) code) != c) code++;
    return code;
}
