static long long gcdFrac(long long x, long long y) {
    return y == 0 ? x : gcdFrac(y, x % y);
}
string solve(string& expression) {
    long long top = 0, bottom = 1;
    size_t i = 0;
    while (i < expression.size()) {
        int sign = 1;
        if (expression[i] == '+' || expression[i] == '-') {
            if (expression[i] == '-') sign = -1;
            i++;
        }
        long long a = 0;
        while (i < expression.size() && isdigit((unsigned char)expression[i])) a = a * 10 + (expression[i++] - '0');
        i++;  // '/'
        long long b = 0;
        while (i < expression.size() && isdigit((unsigned char)expression[i])) b = b * 10 + (expression[i++] - '0');
        a *= sign;
        long long g = gcdFrac(bottom, b);
        long long common = bottom / g * b;
        top = top * (common / bottom) + a * (common / b);
        bottom = common;
        long long h = gcdFrac(llabs(top), bottom);
        top /= h;
        bottom /= h;
    }
    return to_string(top) + "/" + to_string(bottom);
}
