string solve(string& ch) {
    int code = (unsigned char)ch[0];
    if (code >= 48 && code <= 57) return "Digit";
    return "Not Digit";
}
