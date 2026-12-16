string solve(string& A, string& B) {
    double total = stod(A) + stod(B);
    bool isDecimal = A.find('.') != string::npos || B.find('.') != string::npos;
    if (!isDecimal) return to_string((long long)total);
    char buf[64];
    snprintf(buf, sizeof buf, "%.2f", total);
    return buf;
}
