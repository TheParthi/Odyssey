int solve(int a, int b) {
    int count = 0;
    for (long long x = a; x <= b; x++) {
        bool seen[10] = {false};
        bool ok = true;
        long long rest = x;
        while (rest > 0 && ok) {
            int digit = rest % 10;
            if (seen[digit]) ok = false;
            seen[digit] = true;
            rest /= 10;
        }
        if (ok) count++;
    }
    return count;
}
