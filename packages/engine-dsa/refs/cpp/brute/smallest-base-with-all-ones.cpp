string solve(string& n) {
    long long value = stoll(n);
    for (long long base = 2; base < value; base++) {
        long long rest = value;
        while (rest > 0 && rest % base == 1) rest /= base;
        if (rest == 0) return to_string(base);
    }
    return "";
}
