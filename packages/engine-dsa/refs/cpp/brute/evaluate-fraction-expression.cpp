string solve(string& expression) {
    long long top = 0, bottom = 1;
    size_t i = 0;
    while (i < expression.size()) {
        size_t start = i;
        if (expression[i] == '+' || expression[i] == '-') i++;
        while (i < expression.size() && isdigit((unsigned char)expression[i])) i++;
        size_t slash = i;
        i++;
        while (i < expression.size() && isdigit((unsigned char)expression[i])) i++;
        long long a = stoll(expression.substr(start, slash - start));
        long long b = stoll(expression.substr(slash + 1, i - slash - 1));
        top = top * b + a * bottom;
        bottom = bottom * b;
    }
    long long x = llabs(top), y = bottom;
    while (y != 0) {
        long long r = x % y;
        x = y;
        y = r;
    }
    return to_string(top / x) + "/" + to_string(bottom / x);
}
