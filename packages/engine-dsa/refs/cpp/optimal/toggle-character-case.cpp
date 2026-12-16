string solve(string& ch) {
    int code = (unsigned char)ch[0];
    if (code >= 97 && code <= 122) return string(1, (char)(code - 32));
    if (code >= 65 && code <= 90) return string(1, (char)(code + 32));
    return ch;
}
